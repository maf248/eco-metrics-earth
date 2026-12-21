import { createHash } from 'crypto';

import { Logger } from '@nestjs/common';

import {
  ProviderDataError,
  ProviderError,
  ProviderLoadTimeoutError,
  ProviderUnavailableError,
} from '../../../src/common/errors/provider-error';
import {
  OutboundHttpStatusError,
  OutboundNetworkError,
  OutboundTimeoutError,
} from '../../../src/common/http/outbound-http-errors';
import { ProviderFallbackReporter } from '../../../src/common/sentry/provider-fallback-reporter';
import {
  PROVIDER_LOAD_TIMEOUT_MS,
  ProviderSnapshotService,
  SNAPSHOT_EMPTY_READ_TTL_MS,
  SNAPSHOT_FAILED_READ_RETRY_MS,
  SNAPSHOT_REFRESH_INTERVAL_MS,
  SNAPSHOT_STORE_TIMEOUT_MS,
  SNAPSHOT_WARM_START_MAX_AGE_MS,
  SNAPSHOT_WRITE_BACKOFF_MS,
} from '../../../src/common/snapshots/provider-snapshot.service';

import { StubSnapshotStore } from './stub-snapshot-store';

const NOW = new Date('2026-10-28T12:00:00.000Z');
const HOUR_MS = 60 * 60 * 1000;
const PAYLOAD = { data: { answer: 42 }, lastUpdated: '2026-10-27T00:00:00.000Z' };
const PROVIDER_URL = 'https://provider.test/data.csv';

function hashOf(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function hoursAgo(hours: number): string {
  return new Date(NOW.getTime() - hours * HOUR_MS).toISOString();
}

function succeeding<T>(payload: T): jest.Mock<Promise<T>, []> {
  return jest.fn(() => Promise.resolve(payload));
}

function failing(error: Error = new ProviderError('provider down')): jest.Mock<Promise<never>, []> {
  return jest.fn(() => Promise.reject(error));
}

describe('ProviderSnapshotService', () => {
  let store: StubSnapshotStore;
  let service: ProviderSnapshotService;
  let reporter: ProviderFallbackReporter;
  let reportSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    store = new StubSnapshotStore();
    reporter = new ProviderFallbackReporter();
    reportSpy = jest.spyOn(reporter, 'report').mockResolvedValue(undefined);
    service = new ProviderSnapshotService(store, reporter);
  });

  afterEach(() => {
    warnSpy.mockRestore();
    logSpy.mockRestore();
    jest.useRealTimers();
  });

  describe('a category opts in with one call', () => {
    it('should return the payload, the fetch time and the stale flag', async () => {
      const result = await service.resolve('my-category', succeeding(PAYLOAD));

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: NOW.toISOString(), stale: false });
    });

    it.each(['Bad Key!', '', 'UPPER', 'with/slash', 'snake_case'])(
      'should reject the key %j before any store or provider call',
      async (key) => {
        const load = succeeding(PAYLOAD);

        await expect(service.resolve(key, load)).rejects.toThrow('Invalid snapshot key');

        expect(load).not.toHaveBeenCalled();
        expect(store.calls).toEqual([]);
      },
    );
  });

  describe('warm start at a cold start', () => {
    const hung = () => new Promise<never>(() => undefined);

    function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
      let resolve: (value: T) => void = () => undefined;
      const promise = new Promise<T>((done) => {
        resolve = done;
      });
      return { promise, resolve };
    }

    it('should serve a recent snapshot as fresh without waiting for the provider', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      const load = jest.fn(hung);

      const result = await service.resolve('cat', load);

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: hoursAgo(48), stale: false });
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('should read the store once per key and process', async () => {
      for (let i = 0; i < 3; i += 1) {
        await service.resolve('cat', succeeding(PAYLOAD));
      }

      expect(store.count('read')).toBe(1);
    });

    it('should share one read between concurrent first requests', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      const load = jest.fn(hung);

      const [first, second] = await Promise.all([
        service.resolve('cat', load),
        service.resolve('cat', load),
      ]);

      expect(store.count('read')).toBe(1);
      expect(first).toEqual(second);
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('should not load again while the refresh is running', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      const load = jest.fn(hung);
      await service.resolve('cat', load);

      const second = await service.resolve('cat', load);

      expect(second).toEqual({ payload: PAYLOAD, fetchedAt: hoursAgo(48), stale: false });
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('should load again once a hung refresh left the snapshot past the window', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      await service.resolve('cat', jest.fn(hung));
      jest.setSystemTime(new Date(NOW.getTime() + 6 * 24 * HOUR_MS));
      const load = succeeding(PAYLOAD);

      const result = await service.resolve('cat', load);

      expect(load).toHaveBeenCalledTimes(1);
      expect(result.stale).toBe(false);
      expect(result.fetchedAt).toBe(new Date(NOW.getTime() + 6 * 24 * HOUR_MS).toISOString());
    });

    it('should treat a refresh that throws synchronously like a failed one', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      const error = new ProviderError('sync');

      const result = await service.resolve('cat', () => {
        throw error;
      });
      await jest.advanceTimersByTimeAsync(0);
      const load = succeeding(PAYLOAD);
      await service.resolve('cat', load);

      expect(result.stale).toBe(false);
      expect(reportSpy).toHaveBeenCalledWith('cat', error, hoursAgo(48));
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('should keep and persist a successful refresh as the last good value', async () => {
      store.seed('cat', {
        fetchedAt: hoursAgo(48),
        contentHash: hashOf(PAYLOAD),
        payload: PAYLOAD,
      });
      const fresh = { ...PAYLOAD, data: { answer: 43 } };
      const refresh = deferred<typeof fresh>();
      await service.resolve('cat', () => refresh.promise);

      refresh.resolve(fresh);
      await jest.advanceTimersByTimeAsync(0);
      const afterOutage = await service.resolve('cat', failing());

      expect(afterOutage).toEqual({ payload: fresh, fetchedAt: NOW.toISOString(), stale: true });
      expect(store.stored('cat')?.payload).toEqual(fresh);
    });

    it('should report a refresh that fails because of its provider', async () => {
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      const error = new ProviderError('provider down');

      await service.resolve('cat', failing(error));
      await jest.advanceTimersByTimeAsync(0);
      jest.useRealTimers();
      await new Promise((resolve) => setImmediate(resolve));
      process.off('unhandledRejection', unhandled);

      expect(reportSpy).toHaveBeenCalledTimes(1);
      expect(reportSpy).toHaveBeenCalledWith('cat', error, hoursAgo(48));
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Background refresh of "cat"'));
      expect(unhandled).not.toHaveBeenCalled();
    });

    it.each([
      ['network error', new OutboundNetworkError(PROVIDER_URL)],
      ['HTTP status error', new OutboundHttpStatusError(PROVIDER_URL, 503)],
    ])('should still report a refresh that fails with a %s', async (_kind, error) => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });

      await service.resolve('cat', failing(error));
      await jest.advanceTimersByTimeAsync(0);

      expect(reportSpy).toHaveBeenCalledTimes(1);
      expect(reportSpy).toHaveBeenCalledWith('cat', error, hoursAgo(48));
    });

    it('should only log a refresh that times out', async () => {
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });

      await service.resolve('cat', failing(new OutboundTimeoutError(PROVIDER_URL)));
      await jest.advanceTimersByTimeAsync(0);
      jest.useRealTimers();
      await new Promise((resolve) => setImmediate(resolve));
      process.off('unhandledRejection', unhandled);

      expect(reportSpy).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Background refresh of "cat" failed: OutboundTimeoutError'),
      );
      expect(unhandled).not.toHaveBeenCalled();
    });

    it('should report the next request of a key whose refresh timed out', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });
      await service.resolve('cat', failing(new OutboundTimeoutError(PROVIDER_URL)));
      await jest.advanceTimersByTimeAsync(0);
      const error = new ProviderError('provider down');
      const load = failing(error);

      const result = await service.resolve('cat', load);

      expect(load).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: hoursAgo(48), stale: true });
      expect(reportSpy).toHaveBeenCalledTimes(1);
      expect(reportSpy).toHaveBeenCalledWith('cat', error, hoursAgo(48));
    });

    it('should only log a programming error of the refresh', async () => {
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);
      store.seed('cat', { fetchedAt: hoursAgo(48), contentHash: 'h', payload: PAYLOAD });

      await service.resolve('cat', failing(new TypeError('bug')));
      await jest.advanceTimersByTimeAsync(0);
      jest.useRealTimers();
      await new Promise((resolve) => setImmediate(resolve));
      process.off('unhandledRejection', unhandled);

      expect(unhandled).not.toHaveBeenCalled();
      expect(reportSpy).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('TypeError: bug'));
    });

    it('should wait for the provider when the snapshot is older than the window', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(8 * 24), contentHash: 'h', payload: {} });

      const result = await service.resolve('cat', succeeding(PAYLOAD));

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: NOW.toISOString(), stale: false });
    });

    it('should serve a snapshot exactly at the window as fresh', async () => {
      store.seed('cat', {
        fetchedAt: new Date(NOW.getTime() - SNAPSHOT_WARM_START_MAX_AGE_MS).toISOString(),
        contentHash: 'h',
        payload: PAYLOAD,
      });

      expect((await service.resolve('cat', jest.fn(hung))).stale).toBe(false);
    });

    it('should cover a failure with an old snapshot without a second read', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(8 * 24), contentHash: 'h', payload: PAYLOAD });

      const result = await service.resolve('cat', failing());

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: hoursAgo(8 * 24), stale: true });
      expect(store.count('read')).toBe(1);
    });

    it('should fall back to the provider when the read fails', async () => {
      store.failures.set('read', new Error('boom'));

      const result = await service.resolve('cat', succeeding(PAYLOAD));

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: NOW.toISOString(), stale: false });
    });

    it.each([
      ['in the future', new Date(NOW.getTime() + HOUR_MS).toISOString(), false],
      ['unparseable', 'not a date', true],
    ])('should treat a fetchedAt %s by the web rules', async (_, fetchedAt, waits) => {
      store.seed('cat', { fetchedAt, contentHash: 'h', payload: PAYLOAD });
      const load = jest.fn(() => Promise.resolve(PAYLOAD));

      const result = await service.resolve('cat', load);

      expect(result.fetchedAt === NOW.toISOString()).toBe(waits);
      expect(load).toHaveBeenCalledTimes(1);
    });
  });

  describe('reporting a failure hidden by a snapshot', () => {
    it('should report the key, the error and the age of a stored snapshot, and keep the warning', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'x', payload: PAYLOAD });
      const error = new ProviderDataError('unusable');

      const result = await service.resolve('cat', failing(error));

      expect(result.stale).toBe(true);
      expect(reportSpy).toHaveBeenCalledTimes(1);
      expect(reportSpy).toHaveBeenCalledWith('cat', error, hoursAgo(240));
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('serving the snapshot'));
    });

    it('should report a failure hidden by the in-memory snapshot', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));
      expect(reportSpy).not.toHaveBeenCalled();
      const error = new ProviderError('provider down');

      await service.resolve('cat', failing(error));

      expect(reportSpy).toHaveBeenCalledWith('cat', error, NOW.toISOString());
    });

    it('should not report an error it rethrows', async () => {
      await expect(service.resolve('cat', failing())).rejects.toThrow('provider down');

      expect(reportSpy).not.toHaveBeenCalled();
    });

    it('should not report a programming error', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));

      await expect(service.resolve('cat', failing(new Error('bug')))).rejects.toThrow('bug');

      expect(reportSpy).not.toHaveBeenCalled();
    });
  });

  describe('the total time limit of a load', () => {
    const hung = () => new Promise<never>(() => undefined);

    it('should serve the stored snapshot when the load hangs, and report nothing yet', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'x', payload: PAYLOAD });

      const resolving = service.resolve('cat', hung);
      await jest.advanceTimersByTimeAsync(PROVIDER_LOAD_TIMEOUT_MS - 1);
      expect(reportSpy).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(1);

      await expect(resolving).resolves.toEqual({
        payload: PAYLOAD,
        fetchedAt: hoursAgo(240),
        stale: true,
      });
      expect(reportSpy).not.toHaveBeenCalled();
    });

    it('should throw an unavailable error caused by the time limit when nothing is stored', async () => {
      const outcome = service.resolve('cat', hung).catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(PROVIDER_LOAD_TIMEOUT_MS);

      const error = (await outcome) as ProviderUnavailableError;
      expect(error).toBeInstanceOf(ProviderUnavailableError);
      expect(error.snapshotKey).toBe('cat');
      expect(error.cause).toBeInstanceOf(ProviderLoadTimeoutError);
      expect((error.cause as Error).message).toBe('Provider load timed out after 7000 ms');
    });

    it('should return a load that ends just before the limit as fresh, and leave no timer', async () => {
      const resolving = service.resolve(
        'cat',
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(PAYLOAD), PROVIDER_LOAD_TIMEOUT_MS - 1);
          }),
      );
      await jest.advanceTimersByTimeAsync(PROVIDER_LOAD_TIMEOUT_MS - 1);

      expect((await resolving).stale).toBe(false);
      expect(jest.getTimerCount()).toBe(0);
    });

    it('should report a load that fails after the limit when it fails', async () => {
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'x', payload: PAYLOAD });
      const late = new ProviderError('late');

      const resolving = service.resolve(
        'cat',
        () =>
          new Promise<never>((_, reject) => {
            setTimeout(() => reject(late), PROVIDER_LOAD_TIMEOUT_MS * 2);
          }),
      );
      await jest.advanceTimersByTimeAsync(PROVIDER_LOAD_TIMEOUT_MS * 2);
      expect((await resolving).stale).toBe(true);
      jest.useRealTimers();
      await new Promise((resolve) => setImmediate(resolve));
      process.off('unhandledRejection', unhandled);

      expect(unhandled).not.toHaveBeenCalled();
      expect(reportSpy).toHaveBeenCalledTimes(1);
      expect(reportSpy).toHaveBeenCalledWith('cat', late, hoursAgo(240));
    });

    it('should only log a programming error that ends a load after the limit', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'x', payload: PAYLOAD });

      const resolving = service.resolve(
        'cat',
        () =>
          new Promise<never>((_, reject) => {
            setTimeout(() => reject(new TypeError('bug')), PROVIDER_LOAD_TIMEOUT_MS * 2);
          }),
      );
      await jest.advanceTimersByTimeAsync(PROVIDER_LOAD_TIMEOUT_MS * 2);

      expect((await resolving).stale).toBe(true);
      expect(reportSpy).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('TypeError: bug'));
    });

    it('should serve the snapshot when a ProviderError is thrown synchronously', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'x', payload: PAYLOAD });
      const error = new ProviderError('sync');

      const result = await service.resolve('cat', () => {
        throw error;
      });

      expect(result.stale).toBe(true);
      expect(reportSpy).toHaveBeenCalledWith('cat', error, hoursAgo(240));
    });

    it('should only log a load that finishes after the limit', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'x', payload: PAYLOAD });

      const resolving = service.resolve(
        'cat',
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(PAYLOAD), PROVIDER_LOAD_TIMEOUT_MS * 2);
          }),
      );
      await jest.advanceTimersByTimeAsync(PROVIDER_LOAD_TIMEOUT_MS * 2);

      expect((await resolving).stale).toBe(true);
      expect(reportSpy).not.toHaveBeenCalled();
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('finished after the time limit'));
    });
  });

  describe('a successful provider fetch', () => {
    it('should serve it fresh with the call time as fetchedAt', async () => {
      const result = await service.resolve('cat', succeeding(PAYLOAD));

      expect(result.stale).toBe(false);
      expect(result.fetchedAt).toBe(NOW.toISOString());
    });

    it('should serve the first payload as stale when a later load fails in the same instance', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));
      jest.setSystemTime(new Date(NOW.getTime() + HOUR_MS));
      store.calls.length = 0;

      const result = await service.resolve('cat', failing());

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: NOW.toISOString(), stale: true });
      expect(store.count('read')).toBe(0);
    });
  });

  describe('write policy', () => {
    it('should stat once and write once when nothing is stored', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.count('stat')).toBe(1);
      expect(store.count('write')).toBe(1);
      expect(store.stored('cat')).toEqual({
        fetchedAt: NOW.toISOString(),
        contentHash: hashOf(PAYLOAD),
        payload: PAYLOAD,
      });
    });

    it('should not rewrite an unchanged snapshot fetched 2 hours ago', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(2), contentHash: hashOf(PAYLOAD), payload: PAYLOAD });

      await service.resolve('cat', succeeding(PAYLOAD));
      await jest.advanceTimersByTimeAsync(0);

      expect(store.count('stat')).toBe(1);
      expect(store.count('write')).toBe(0);
    });

    it('should write when the stored hash differs', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(2), contentHash: 'other', payload: {} });

      await service.resolve('cat', succeeding(PAYLOAD));
      // A recent stored snapshot is warm-started: its write comes from the background refresh.
      await jest.advanceTimersByTimeAsync(0);

      expect(store.count('write')).toBe(1);
    });

    it('should refresh an unchanged snapshot stored 25 hours ago', async () => {
      store.seed('cat', {
        fetchedAt: hoursAgo(25),
        contentHash: hashOf(PAYLOAD),
        payload: PAYLOAD,
      });

      await service.resolve('cat', succeeding(PAYLOAD));
      // A recent stored snapshot is warm-started: its write comes from the background refresh.
      await jest.advanceTimersByTimeAsync(0);

      expect(store.count('write')).toBe(1);
      expect(store.stored('cat')?.fetchedAt).toBe(NOW.toISOString());
    });

    it('should refresh an unchanged snapshot stored exactly 24 hours ago', async () => {
      store.seed('cat', {
        fetchedAt: new Date(NOW.getTime() - SNAPSHOT_REFRESH_INTERVAL_MS).toISOString(),
        contentHash: hashOf(PAYLOAD),
        payload: PAYLOAD,
      });

      await service.resolve('cat', succeeding(PAYLOAD));
      // A recent stored snapshot is warm-started: its write comes from the background refresh.
      await jest.advanceTimersByTimeAsync(0);

      expect(store.count('write')).toBe(1);
    });

    it('should write when the stored fetchedAt cannot be parsed', async () => {
      store.seed('cat', { fetchedAt: 'garbage', contentHash: hashOf(PAYLOAD), payload: PAYLOAD });

      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.count('write')).toBe(1);
    });

    it('should cost nothing on repeated identical successes within 24 hours', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));
      store.calls.length = 0;

      jest.setSystemTime(new Date(NOW.getTime() + 2 * HOUR_MS));
      await service.resolve('cat', succeeding(PAYLOAD));
      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.calls).toEqual([]);
    });

    it('should not stat again after a first success that skipped the write', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(2), contentHash: hashOf(PAYLOAD), payload: PAYLOAD });
      await service.resolve('cat', succeeding(PAYLOAD));
      await jest.advanceTimersByTimeAsync(0);
      store.calls.length = 0;

      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.calls).toEqual([]);
    });

    it('should write a later change in the same process without a new stat', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));
      store.calls.length = 0;
      const changed = { ...PAYLOAD, data: { answer: 43 } };

      await service.resolve('cat', succeeding(changed));

      expect(store.count('stat')).toBe(0);
      expect(store.count('write')).toBe(1);
      expect(store.stored('cat')?.payload).toEqual(changed);
    });

    it('should write again once 25 hours passed in the same process', async () => {
      await service.resolve('cat', succeeding(PAYLOAD));
      store.calls.length = 0;

      jest.setSystemTime(new Date(NOW.getTime() + 25 * HOUR_MS));
      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.count('stat')).toBe(0);
      expect(store.count('write')).toBe(1);
    });

    it('should track each key independently', async () => {
      await service.resolve('first', succeeding(PAYLOAD));
      await service.resolve('second', succeeding(PAYLOAD));

      expect(store.calls.map(({ operation, key }) => `${operation}:${key}`)).toEqual([
        'read:first',
        'stat:first',
        'write:first',
        'read:second',
        'stat:second',
        'write:second',
      ]);
    });

    it('should share one persistence attempt between concurrent successes of a key', async () => {
      await Promise.all([
        service.resolve('cat', succeeding(PAYLOAD)),
        service.resolve('cat', succeeding(PAYLOAD)),
        service.resolve('cat', succeeding(PAYLOAD)),
      ]);

      expect(store.count('stat')).toBe(1);
      expect(store.count('write')).toBe(1);
    });

    it('should download a payload only at the warm start of a key', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'other', payload: {} });

      await service.resolve('cat', succeeding(PAYLOAD));
      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.count('read')).toBe(1);
    });
  });

  describe('read policy', () => {
    it('should serve the stored snapshot when the provider fails', async () => {
      const stored = { ...PAYLOAD, data: { answer: 7 } };
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: hashOf(stored), payload: stored });

      const result = await service.resolve('cat', failing());

      expect(result).toEqual({ payload: stored, fetchedAt: hoursAgo(240), stale: true });
      expect(store.count('read')).toBe(1);
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('should serve a ProviderDataError the same way', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'h', payload: PAYLOAD });

      const result = await service.resolve('cat', failing(new ProviderDataError('no rows')));

      expect(result.stale).toBe(true);
    });

    it('should throw an unavailable error naming the key when nothing is stored', async () => {
      const error = new ProviderError('provider down');

      const thrown = await service
        .resolve('cat', failing(error))
        .catch((reason: unknown) => reason);

      expect(thrown).toBeInstanceOf(ProviderUnavailableError);
      expect(thrown).toMatchObject({
        snapshotKey: 'cat',
        cause: error,
        message: 'No data to serve for "cat": ProviderError: provider down',
      });
      expect(store.count('read')).toBe(1);
    });

    it('should not read the store again after serving a stored snapshot', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'h', payload: PAYLOAD });
      await service.resolve('cat', failing());

      const second = await service.resolve('cat', failing());

      expect(second.payload).toEqual(PAYLOAD);
      expect(store.count('read')).toBe(1);
    });

    it('should rethrow a plain Error untouched, without a read beyond the warm start', async () => {
      store.seed('cat', { fetchedAt: hoursAgo(240), contentHash: 'h', payload: PAYLOAD });
      const bug = new TypeError('bug');

      await expect(service.resolve('cat', failing(bug))).rejects.toBe(bug);

      expect(store.count('read')).toBe(1);
    });
  });

  describe('nothing stored during an outage', () => {
    it('should read once, not on every failing request, when nothing is stored', async () => {
      for (let i = 0; i < 5; i += 1) {
        await expect(service.resolve('cat', failing())).rejects.toBeInstanceOf(ProviderError);
      }

      expect(store.count('read')).toBe(1);
    });

    it('should read again after the empty-read window', async () => {
      await service.resolve('cat', failing()).catch(() => undefined);
      jest.setSystemTime(new Date(NOW.getTime() + SNAPSHOT_EMPTY_READ_TTL_MS));
      store.seed('cat', { fetchedAt: hoursAgo(5), contentHash: 'h', payload: PAYLOAD });

      const result = await service.resolve('cat', failing());

      expect(result.stale).toBe(true);
      expect(store.count('read')).toBe(2);
    });

    it('should retry a failed read sooner than an empty one', async () => {
      store.failures.set('read', new Error('boom'));
      await service.resolve('cat', failing()).catch(() => undefined);
      await service.resolve('cat', failing()).catch(() => undefined);
      expect(store.count('read')).toBe(1);

      jest.setSystemTime(new Date(NOW.getTime() + SNAPSHOT_FAILED_READ_RETRY_MS));
      await service.resolve('cat', failing()).catch(() => undefined);

      expect(store.count('read')).toBe(2);
    });
  });

  describe('storage failures', () => {
    it('should swallow a write failure and return the fresh result with a warning', async () => {
      store.failures.set('write', new Error('403 forbidden'));

      const result = await service.resolve('cat', succeeding(PAYLOAD));

      expect(result).toEqual({ payload: PAYLOAD, fetchedAt: NOW.toISOString(), stale: false });
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('write failed for "cat"'));
    });

    it('should cost one write per backoff window across many successes when writes fail', async () => {
      store.failures.set('write', new Error('403 forbidden'));

      for (let i = 0; i < 5; i += 1) {
        await service.resolve('cat', succeeding(PAYLOAD));
      }
      expect(store.count('write')).toBe(1);

      jest.setSystemTime(new Date(NOW.getTime() + SNAPSHOT_WRITE_BACKOFF_MS));
      for (let i = 0; i < 5; i += 1) {
        await service.resolve('cat', succeeding(PAYLOAD));
      }
      expect(store.count('write')).toBe(2);
    });

    it('should resume normal writing once a write succeeds after the backoff', async () => {
      store.failures.set('write', new Error('403 forbidden'));
      await service.resolve('cat', succeeding(PAYLOAD));
      store.failures.clear();
      jest.setSystemTime(new Date(NOW.getTime() + SNAPSHOT_WRITE_BACKOFF_MS));

      await service.resolve('cat', succeeding(PAYLOAD));
      await service.resolve('cat', succeeding(PAYLOAD));

      expect(store.count('write')).toBe(2);
      expect(store.stored('cat')?.payload).toEqual(PAYLOAD);
    });

    it.each(['reject', 'hang'] as const)(
      'should cost one stat per process when stat fails by %s',
      async (mode) => {
        if (mode === 'reject') {
          store.failures.set('stat', new Error('boom'));
        } else {
          store.hanging.add('stat');
        }

        for (let i = 0; i < 4; i += 1) {
          const pending = service.resolve('cat', succeeding({ ...PAYLOAD, data: { answer: i } }));
          await jest.advanceTimersByTimeAsync(SNAPSHOT_STORE_TIMEOUT_MS);
          await pending;
        }

        expect(store.count('stat')).toBe(1);
      },
    );

    it('should bound the response latency by a single timeout when the whole store hangs', async () => {
      store.hanging.add('stat');
      store.hanging.add('write');
      let settled = false;

      const pending = service.resolve('cat', succeeding(PAYLOAD)).then((result) => {
        settled = true;
        return result;
      });
      await jest.advanceTimersByTimeAsync(SNAPSHOT_STORE_TIMEOUT_MS);

      expect(settled).toBe(true);
      await expect(pending).resolves.toMatchObject({ payload: PAYLOAD, stale: false });
    });

    it('should swallow a stat failure and attempt the write as if nothing were stored', async () => {
      store.failures.set('stat', new Error('boom'));

      const result = await service.resolve('cat', succeeding(PAYLOAD));

      expect(result.stale).toBe(false);
      expect(store.count('write')).toBe(1);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('stat failed for "cat"'));
    });

    it('should throw an unavailable error caused by the ProviderError when the read fails', async () => {
      store.failures.set('read', new Error('boom'));
      const error = new ProviderError('provider down');

      const thrown = await service
        .resolve('cat', failing(error))
        .catch((reason: unknown) => reason);

      expect(thrown).toBeInstanceOf(ProviderUnavailableError);
      expect(thrown).toMatchObject({ cause: error });

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('read failed for "cat"'));
    });

    it('should log a non-Error rejection as text', async () => {
      store.write = () => Promise.reject('plain string');

      await service.resolve('cat', succeeding(PAYLOAD));

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('plain string'));
    });

    it('should never log the payload', async () => {
      store.failEverything();
      const secret = { data: { token: 'do-not-log-me' }, lastUpdated: 'x' };

      await service.resolve('cat', succeeding(secret));
      await service.resolve('other', failing()).catch(() => undefined);

      for (const [message] of warnSpy.mock.calls) {
        expect(String(message)).not.toContain('do-not-log-me');
      }
    });

    it.each(['stat', 'write'] as const)(
      'should continue after the timeout when %s never settles',
      async (operation) => {
        store.hanging.add(operation);

        const pending = service.resolve('cat', succeeding(PAYLOAD));
        await jest.advanceTimersByTimeAsync(SNAPSHOT_STORE_TIMEOUT_MS);

        await expect(pending).resolves.toMatchObject({ payload: PAYLOAD, stale: false });
        expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('timed out'));
      },
    );

    it('should throw after the store timeout when read never settles', async () => {
      store.hanging.add('read');
      const error = new ProviderError('provider down');

      const pending = service.resolve('cat', failing(error));
      const assertion = expect(pending).rejects.toEqual(
        expect.objectContaining({ name: 'ProviderUnavailableError', cause: error }),
      );
      await jest.advanceTimersByTimeAsync(SNAPSHOT_STORE_TIMEOUT_MS);

      await assertion;
    });
  });
});
