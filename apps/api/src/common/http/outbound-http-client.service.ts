import { Inject, Injectable, Logger } from '@nestjs/common';

import { AppConfigService } from '../../config/app-config.service';
import { ProviderDataError } from '../errors/provider-error';

import {
  OutboundHttpError,
  OutboundHttpStatusError,
  OutboundNetworkError,
  OutboundTimeoutError,
} from './outbound-http-errors';

export type OutboundFetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

export const OUTBOUND_FETCH = Symbol('OUTBOUND_FETCH');

export const USER_AGENT = 'eco-metrics-earth-api (+https://github.com/maf248/eco-metrics-earth)';

/** A successful request slower than this is logged, to see how close providers get to the limits. */
export const OUTBOUND_SLOW_REQUEST_MS = 3_000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** A binary download: the body and the `Last-Modified` header when the server sent one. */
export interface OutboundBytes {
  body: Uint8Array;
  lastModified?: string;
}

/** Host and path only: the query string makes every line unique without saying more. */
function describeTarget(url: string): { host: string; path: string } {
  try {
    const { host, pathname } = new URL(url);
    return { host, path: pathname };
  } catch {
    return { host: 'unknown', path: url.split('?')[0] };
  }
}

function failureReason(error: OutboundHttpError): string {
  if (error instanceof OutboundHttpStatusError) {
    return `HTTP ${error.status}`;
  }
  return error instanceof OutboundTimeoutError ? 'timeout' : 'network error';
}

/** Reads the body of an accepted response; it runs inside the attempt, under its timeout. */
type ResponseReader<T> = (response: Response, url: string) => Promise<T>;

const readText: ResponseReader<string> = (response) => response.text();

/**
 * Reads at most `maxBytes` of the body, so an oversized download is dropped as it arrives instead
 * of being held in memory. Oversize is unusable content (`ProviderDataError`), not a transient
 * failure: it is never retried.
 */
async function readBounded(response: Response, url: string, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = (): ProviderDataError =>
    new ProviderDataError(`Outbound response exceeds ${maxBytes} bytes: ${url}`);

  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel();
    throw tooLarge();
  }
  if (response.body === null) {
    return new Uint8Array();
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    size += chunk.value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(chunk.value);
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

@Injectable()
export class OutboundHttpClient {
  private static readonly RETRY_DELAYS_MS = [500, 1000];
  private static readonly MAX_ATTEMPTS = 3;
  private readonly logger = new Logger(OutboundHttpClient.name);

  constructor(
    @Inject(OUTBOUND_FETCH)
    private readonly outboundFetch: OutboundFetch,
    private readonly appConfig: AppConfigService,
  ) {}

  async getText(url: string): Promise<string> {
    return this.execute(url, readText);
  }

  /**
   * Fetches a binary body of at most `maxBytes` with the same retries, timeout and `User-Agent` as
   * the text reads. A larger body throws a `ProviderDataError` without retry.
   */
  async getBytes(url: string, maxBytes: number): Promise<OutboundBytes> {
    return this.execute(url, async (response) => ({
      body: await readBounded(response, url, maxBytes),
      lastModified: response.headers.get('last-modified') ?? undefined,
    }));
  }

  /**
   * Fetches and parses a JSON body. A body that is not valid JSON is not a
   * transient failure, so the resulting `SyntaxError` propagates without retry
   * for the caller to map onto its own error contract.
   */
  async getJson(url: string): Promise<unknown> {
    const body = await this.execute(url, readText);
    return JSON.parse(body) as unknown;
  }

  private async execute<T>(url: string, read: ResponseReader<T>): Promise<T> {
    const maxAttempts = OutboundHttpClient.MAX_ATTEMPTS;
    const target = describeTarget(url);
    let lastError: OutboundHttpError | undefined;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const startedAt = performance.now();
      try {
        const result = await this.attemptOnce(url, read);
        const durationMs = Math.round(performance.now() - startedAt);
        if (lastError !== undefined) {
          this.logger.log(
            { ...target, attempt: attempt + 1, maxAttempts, durationMs },
            `Provider request recovered on attempt ${attempt + 1}/${maxAttempts}: ${target.host}${target.path}`,
          );
        }
        if (durationMs > OUTBOUND_SLOW_REQUEST_MS) {
          this.logger.warn(
            { ...target, attempt: attempt + 1, maxAttempts, durationMs },
            `Slow provider request (${durationMs} ms): ${target.host}${target.path}`,
          );
        }
        return result;
      } catch (error) {
        if (!(error instanceof OutboundHttpError)) {
          throw error;
        }

        lastError = error;
        const willRetry =
          this.isRetryable(error) && attempt < OutboundHttpClient.RETRY_DELAYS_MS.length;
        const reason = failureReason(error);
        this.logger.warn(
          {
            ...target,
            attempt: attempt + 1,
            maxAttempts,
            reason,
            willRetry,
            durationMs: Math.round(performance.now() - startedAt),
          },
          `Provider request attempt ${attempt + 1}/${maxAttempts} failed (${reason}): ${target.host}${target.path}`,
        );

        if (!willRetry) {
          throw error;
        }

        await delay(OutboundHttpClient.RETRY_DELAYS_MS[attempt]);
      }
    }

    throw lastError ?? new OutboundHttpError(`Outbound request failed: ${url}`, url);
  }

  // The body is read inside the attempt so the per-attempt timeout and the
  // retry policy also cover an upstream that stalls after sending headers.
  private async attemptOnce<T>(url: string, read: ResponseReader<T>): Promise<T> {
    try {
      const response = await this.outboundFetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
        },
        signal: AbortSignal.timeout(this.appConfig.owidHttpTimeoutMs),
      });

      if (!response.ok) {
        throw new OutboundHttpStatusError(url, response.status);
      }

      return await read(response, url);
    } catch (error) {
      if (error instanceof OutboundHttpError || error instanceof ProviderDataError) {
        throw error;
      }

      if (this.isTimeoutError(error)) {
        throw new OutboundTimeoutError(url, error);
      }

      throw new OutboundNetworkError(url, error);
    }
  }

  private isRetryable(error: OutboundHttpError): boolean {
    if (error instanceof OutboundHttpStatusError) {
      return error.status === 408 || error.status === 429 || error.status >= 500;
    }

    return true;
  }

  private isTimeoutError(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'TimeoutError';
  }
}
