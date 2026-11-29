import * as Sentry from '@sentry/nestjs';

import type { ProviderError } from '../errors/provider-error';

import { SENTRY_FLUSH_TIMEOUT_MS } from './sentry-flush';
import { PROVIDER_GROUP_WINDOW_MS, SentryThrottle } from './sentry-throttle';

const FALLBACK_EVENT_GROUP = 'provider-fallback';

/**
 * Reports to Sentry a provider failure that a stored snapshot hid: the response is a `200`, so
 * the exception filter never sees it. Each snapshot key is its own issue, reported at most once
 * per window, and its level is `error` because Sentry only emails for high priority issues.
 */
export class ProviderFallbackReporter {
  constructor(private readonly throttle: SentryThrottle = new SentryThrottle()) {}

  /**
   * Waits (bounded) for the transport, because Cloud Run throttles the CPU once the response is
   * written. Never throws: a Sentry failure must not change the response.
   */
  async report(key: string, error: ProviderError, fetchedAt: string): Promise<void> {
    try {
      if (!this.throttle.admit(`${FALLBACK_EVENT_GROUP}:${key}`, PROVIDER_GROUP_WINDOW_MS)) {
        return;
      }
      Sentry.captureException(error, {
        fingerprint: [FALLBACK_EVENT_GROUP, key],
        level: 'error',
        tags: { snapshotKey: key },
        extra: { snapshotFetchedAt: fetchedAt },
      });
      await Sentry.flush(SENTRY_FLUSH_TIMEOUT_MS);
    } catch {
      // Sentry is an additional view: ignore its failures.
    }
  }
}
