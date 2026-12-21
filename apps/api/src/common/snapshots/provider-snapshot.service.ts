import { createHash } from 'crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';

import {
  ProviderError,
  ProviderLoadTimeoutError,
  ProviderUnavailableError,
} from '../errors/provider-error';
import { OutboundTimeoutError } from '../http/outbound-http-errors';
import { ProviderFallbackReporter } from '../sentry/provider-fallback-reporter';

import { SNAPSHOT_STORE, type SnapshotStore, type StoredSnapshot } from './snapshot-store';

/**
 * Total time a load may take, with all its requests and retries. The web gives up on a read after
 * 10 s, which leaves 3 s for the snapshot read (a slow bucket, or the warm-start read of a key
 * whose snapshot is missing or old, can exceed it).
 */
export const PROVIDER_LOAD_TIMEOUT_MS = 7_000;

/** A stored snapshot is rewritten at most this often when its content did not change. */
export const SNAPSHOT_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * A snapshot up to this age is served as fresh at a key's first request in a process, while the
 * provider is refreshed in the background. It matches the web's silent window for stale data, so
 * a warm-started payload never hides a notice the stale path would show.
 */
export const SNAPSHOT_WARM_START_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Upper bound of every store call: a slow bucket must never hold a response hostage. */
export const SNAPSHOT_STORE_TIMEOUT_MS = 5_000;

/**
 * After a failed write, a key is not written again for this long: a 403 or an
 * outage must not cost an operation per response.
 */
export const SNAPSHOT_WRITE_BACKOFF_MS = 60 * 60 * 1000;

/**
 * How long "nothing stored" is remembered after a provider failure, so an outage
 * costs one read, not one per request.
 */
export const SNAPSHOT_EMPTY_READ_TTL_MS = 60 * 60 * 1000;

/** A failed or timed-out read is retried sooner than an authoritative "nothing stored". */
export const SNAPSHOT_FAILED_READ_RETRY_MS = 60 * 1000;

const KEY_PATTERN = /^[a-z0-9-]+$/;

export interface Snapshotted<T> {
  payload: T;
  /** ISO 8601 time of the last successful provider fetch of `payload`. */
  fetchedAt: string;
  /** `true` when `payload` is a stored last-known-good value served because the provider failed. */
  stale: boolean;
}

interface LastGood {
  payload: unknown;
  fetchedAt: string;
}

interface Persisted {
  hash: string;
  /** Epoch ms of the stored snapshot's `fetchedAt`. */
  at: number;
}

type Guarded<T> = { ok: true; value: T } | { ok: false };

function describeError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

/** Same rules as the web: a future time counts as age 0, an unparseable one is never recent. */
function isRecent(fetchedAt: string, now: number): boolean {
  const at = Date.parse(fetchedAt);
  return !Number.isNaN(at) && now - at <= SNAPSHOT_WARM_START_MAX_AGE_MS;
}

/**
 * The only thing a provider-backed category needs to survive a provider outage:
 * `resolve(key, load)` runs the category's assembly and serves its result, or,
 * when the provider fails or takes too long, the last good payload (in memory
 * first, then the store), and reports that the provider failed. The first request
 * of a key in a process serves a recent stored snapshot without waiting for the
 * provider, which is then refreshed in the background. It decides when the store
 * is written (content changed or older than 24 h) so the bucket stays inside the
 * free tier, and no store failure ever changes the outcome of a successful load.
 */
@Injectable()
export class ProviderSnapshotService {
  private readonly logger = new Logger(ProviderSnapshotService.name);
  private readonly lastGood = new Map<string, LastGood>();
  private readonly lastPersisted = new Map<string, Persisted>();
  private readonly writesInFlight = new Map<string, Promise<void>>();
  /** Keys whose first-success `stat` was attempted, whatever its outcome. */
  private readonly statAttempted = new Set<string>();
  /** Epoch ms before which a key is not written again after a failed write. */
  private readonly writeBackoffUntil = new Map<string, number>();
  /** Epoch ms before which a key is not read again after a read found nothing or failed. */
  private readonly readSkipUntil = new Map<string, number>();
  /** Warm starts in progress, shared by the concurrent first requests of a key. */
  private readonly warmStarts = new Map<string, Promise<Snapshotted<unknown> | undefined>>();
  /** Keys whose warm start is over, whatever its outcome: one per key and process. */
  private readonly warmStarted = new Set<string>();
  /** Keys whose background refresh is running. */
  private readonly refreshesInFlight = new Set<string>();

  constructor(
    @Inject(SNAPSHOT_STORE) private readonly store: SnapshotStore,
    private readonly fallbackReporter: ProviderFallbackReporter,
  ) {}

  // `key` must come from a fixed set of developer constants (one per category):
  // per-key state is never evicted.
  async resolve<T>(key: string, load: () => Promise<T>): Promise<Snapshotted<T>> {
    if (!KEY_PATTERN.test(key)) {
      throw new Error(
        `Invalid snapshot key "${key}". Key must be a non-empty lowercase kebab string.`,
      );
    }

    const warm = await this.warmStart(key, load);
    if (warm !== undefined) {
      return warm as Snapshotted<T>;
    }

    // A refresh that never settles must not keep an aging snapshot fresh: past the window the
    // usual path runs again.
    const remembered = this.lastGood.get(key);
    if (
      this.refreshesInFlight.has(key) &&
      remembered !== undefined &&
      isRecent(remembered.fetchedAt, Date.now())
    ) {
      return { payload: remembered.payload as T, fetchedAt: remembered.fetchedAt, stale: false };
    }

    const loading = Promise.resolve().then(load);
    let payload: T;
    try {
      // A load that ends after the limit is not aborted: it still fills the provider cache.
      payload = await this.withTimeout(
        loading,
        PROVIDER_LOAD_TIMEOUT_MS,
        new ProviderLoadTimeoutError(PROVIDER_LOAD_TIMEOUT_MS),
      );
    } catch (error) {
      // A plain Error is a bug, not an outage: it must stay a 500 and never be masked.
      if (!(error instanceof ProviderError)) {
        throw error;
      }
      const snapshot = await this.recover<T>(key);
      if (snapshot === undefined) {
        throw new ProviderUnavailableError(key, error);
      }
      this.logger.warn(
        `Provider failed for "${key}" (${describeError(error)}); serving the snapshot from ${snapshot.fetchedAt}`,
      );
      if (error instanceof ProviderLoadTimeoutError) {
        this.reportIfLoadFails(key, loading, snapshot.fetchedAt);
      } else {
        await this.fallbackReporter.report(key, error, snapshot.fetchedAt);
      }

      return { payload: snapshot.payload, fetchedAt: snapshot.fetchedAt, stale: true };
    }

    const fetchedAt = new Date();
    await this.remember(key, payload, fetchedAt);

    return { payload, fetchedAt: fetchedAt.toISOString(), stale: false };
  }

  /**
   * The first request of a key in a process reads the store once. A recent snapshot is served
   * fresh and the provider is refreshed in the background; anything else leaves the request on the
   * usual path, with an older snapshot already in memory for a provider failure.
   */
  private async warmStart<T>(
    key: string,
    load: () => Promise<T>,
  ): Promise<Snapshotted<unknown> | undefined> {
    if (this.warmStarted.has(key)) {
      return undefined;
    }

    let pending = this.warmStarts.get(key);
    if (pending === undefined) {
      pending = this.readOnColdStart(key, load).finally(() => {
        this.warmStarted.add(key);
        this.warmStarts.delete(key);
      });
      this.warmStarts.set(key, pending);
    }

    return pending;
  }

  private async readOnColdStart<T>(
    key: string,
    load: () => Promise<T>,
  ): Promise<Snapshotted<unknown> | undefined> {
    const snapshot = await this.readStore(key);
    if (snapshot === undefined) {
      return undefined;
    }
    this.lastGood.set(key, { payload: snapshot.payload, fetchedAt: snapshot.fetchedAt });
    if (!isRecent(snapshot.fetchedAt, Date.now())) {
      return undefined;
    }

    this.refresh(key, load, snapshot.fetchedAt);
    return { payload: snapshot.payload, fetchedAt: snapshot.fetchedAt, stale: false };
  }

  private refresh<T>(key: string, load: () => Promise<T>, servedFetchedAt: string): void {
    this.refreshesInFlight.add(key);
    Promise.resolve()
      .then(load)
      .then(
        (payload) => this.remember(key, payload, new Date()),
        async (error: unknown) => {
          this.logger.warn(`Background refresh of "${key}" failed: ${describeError(error)}`);
          // Runs after the response on a throttled CPU, so a timeout only means late timers;
          // the key's next request reports a real outage.
          if (error instanceof ProviderError && !(error instanceof OutboundTimeoutError)) {
            await this.fallbackReporter.report(key, error, servedFetchedAt);
          }
        },
      )
      .finally(() => {
        this.refreshesInFlight.delete(key);
      });
  }

  /** Reports a load that passed the time limit only if it then fails because of its provider. */
  private reportIfLoadFails(key: string, loading: Promise<unknown>, servedFetchedAt: string): void {
    loading.then(
      () => {
        this.logger.log(`Provider load of "${key}" finished after the time limit`);
      },
      async (error: unknown) => {
        this.logger.warn(
          `Provider load of "${key}" failed after the time limit: ${describeError(error)}`,
        );
        if (error instanceof ProviderError) {
          await this.fallbackReporter.report(key, error, servedFetchedAt);
        }
      },
    );
  }

  /** A successful load becomes the last good value of the key and goes through the write policy. */
  private async remember(key: string, payload: unknown, fetchedAt: Date): Promise<void> {
    this.lastGood.set(key, { payload, fetchedAt: fetchedAt.toISOString() });
    await this.persist(key, payload, fetchedAt);
  }

  /** In-memory last good value first; otherwise one store read, remembered if found. */
  private async recover<T>(key: string): Promise<{ payload: T; fetchedAt: string } | undefined> {
    const remembered = this.lastGood.get(key);
    if (remembered !== undefined) {
      return { payload: remembered.payload as T, fetchedAt: remembered.fetchedAt };
    }

    const snapshot = await this.readStore<T>(key);
    if (snapshot === undefined) {
      return undefined;
    }
    this.lastGood.set(key, { payload: snapshot.payload, fetchedAt: snapshot.fetchedAt });

    return { payload: snapshot.payload, fetchedAt: snapshot.fetchedAt };
  }

  /**
   * One guarded store read, skipped while a recent read of the key found nothing (1 h) or failed
   * (1 min), so an outage costs one read per window rather than one per request.
   */
  private async readStore<T>(key: string): Promise<StoredSnapshot<T> | undefined> {
    if (Date.now() < (this.readSkipUntil.get(key) ?? 0)) {
      return undefined;
    }

    const read = await this.guard(key, 'read', () => this.store.read<T>(key));
    if (!read.ok || read.value === undefined) {
      const retryAfter = read.ok ? SNAPSHOT_EMPTY_READ_TTL_MS : SNAPSHOT_FAILED_READ_RETRY_MS;
      this.readSkipUntil.set(key, Date.now() + retryAfter);
      return undefined;
    }

    return read.value;
  }

  /**
   * Concurrent successes of one key share a single persistence attempt. A payload that
   * arrives while one is in flight is not written by it: the next success persists the
   * newer content (the hash differs), so nothing is lost beyond one request's delay.
   * The whole step is bounded by a single timeout, so a hung bucket delays a response
   * by at most `SNAPSHOT_STORE_TIMEOUT_MS`, however many calls the policy would make.
   */
  private async persist(key: string, payload: unknown, fetchedAt: Date): Promise<void> {
    let task = this.writesInFlight.get(key);
    if (task === undefined) {
      task = this.persistNow(key, payload, fetchedAt).finally(() => {
        this.writesInFlight.delete(key);
      });
      this.writesInFlight.set(key, task);
    }

    try {
      await this.withTimeout(task);
    } catch (error) {
      this.logger.warn(`Snapshot persistence for "${key}" gave up: ${describeError(error)}`);
    }
  }

  private async persistNow(key: string, payload: unknown, fetchedAt: Date): Promise<void> {
    // Assembly is deterministic, so equal content gives an equal hash.
    const hash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    const now = fetchedAt.getTime();

    let persisted = this.lastPersisted.get(key);
    if (persisted === undefined && !this.statAttempted.has(key)) {
      // First success of this key in this process: one metadata-only request decides
      // whether a cold start has to write at all. It is attempted once per process
      // whatever its outcome, so a failing or hung `stat` never repeats.
      this.statAttempted.add(key);
      const stat = await this.guard(key, 'stat', () => this.store.stat(key));
      if (stat.ok && stat.value !== undefined) {
        persisted = { hash: stat.value.contentHash, at: Date.parse(stat.value.fetchedAt) };
      }
    }

    // An unparseable stored time is NaN, which is never "recent": it forces a write.
    if (
      persisted !== undefined &&
      persisted.hash === hash &&
      now - persisted.at < SNAPSHOT_REFRESH_INTERVAL_MS
    ) {
      this.lastPersisted.set(key, persisted);
      return;
    }

    if (Date.now() < (this.writeBackoffUntil.get(key) ?? 0)) {
      return;
    }

    const written = await this.guard(key, 'write', () =>
      this.store.write(key, { fetchedAt: fetchedAt.toISOString(), contentHash: hash, payload }),
    );
    if (written.ok) {
      this.lastPersisted.set(key, { hash, at: now });
      this.writeBackoffUntil.delete(key);
    } else {
      this.writeBackoffUntil.set(key, Date.now() + SNAPSHOT_WRITE_BACKOFF_MS);
    }
  }

  private async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs = SNAPSHOT_STORE_TIMEOUT_MS,
    timeoutError = new Error(`timed out after ${timeoutMs} ms`),
  ): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(timeoutError), timeoutMs);
      });

      return await Promise.race([promise, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Runs a store call with a timeout and turns any failure into a warning and `{ ok: false }`. */
  private async guard<T>(
    key: string,
    operation: 'stat' | 'read' | 'write',
    call: () => Promise<T>,
  ): Promise<Guarded<T>> {
    try {
      return { ok: true, value: await this.withTimeout(call()) };
    } catch (error) {
      this.logger.warn(`Snapshot store ${operation} failed for "${key}": ${describeError(error)}`);

      return { ok: false };
    }
  }
}
