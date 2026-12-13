import * as Sentry from '@sentry/nestjs';

import { ProviderDataError, ProviderError } from '../../../src/common/errors/provider-error';
import { ProviderFallbackReporter } from '../../../src/common/sentry/provider-fallback-reporter';
import {
  PROVIDER_GROUP_WINDOW_MS,
  SentryThrottle,
} from '../../../src/common/sentry/sentry-throttle';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
  flush: jest.fn(),
}));

const captureException = Sentry.captureException as jest.Mock;
const flush = Sentry.flush as jest.Mock;

const FETCHED_AT = '2026-10-18T12:00:00.000Z';

describe('ProviderFallbackReporter', () => {
  let current: number;
  let reporter: ProviderFallbackReporter;

  beforeEach(() => {
    current = 1_000_000;
    captureException.mockReset();
    flush.mockReset().mockResolvedValue(true);
    reporter = new ProviderFallbackReporter(new SentryThrottle(() => current));
  });

  it('should capture the failure as a high priority issue of its key and flush it', async () => {
    const error = new ProviderDataError('No World entity');

    await reporter.report('ocean-health-sea-level', error, FETCHED_AT);

    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException).toHaveBeenCalledWith(error, {
      fingerprint: ['provider-fallback', 'ocean-health-sea-level'],
      level: 'warning',
      tags: { snapshotKey: 'ocean-health-sea-level' },
      extra: { snapshotFetchedAt: FETCHED_AT },
    });
    expect(flush).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledWith(2000);
  });

  it('should wait for the flush', async () => {
    let finishFlush: (value: boolean) => void = () => undefined;
    flush.mockReturnValue(new Promise<boolean>((resolve) => (finishFlush = resolve)));
    let settled = false;

    const report = reporter.report('cat', new ProviderError('down'), FETCHED_AT).then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);

    finishFlush(true);
    await report;
    expect(settled).toBe(true);
  });

  it('should neither capture nor flush a repeat of the key until the window passes', async () => {
    await reporter.report('cat', new ProviderError('first'), FETCHED_AT);
    current += 10 * 60 * 1000;
    await reporter.report('cat', new ProviderError('second'), FETCHED_AT);

    expect(captureException).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledTimes(1);

    current = 1_000_000 + PROVIDER_GROUP_WINDOW_MS;
    await reporter.report('cat', new ProviderError('third'), FETCHED_AT);

    expect(captureException).toHaveBeenCalledTimes(2);
  });

  it('should report different keys within the window', async () => {
    await reporter.report('a', new ProviderError('down'), FETCHED_AT);
    await reporter.report('b', new ProviderError('down'), FETCHED_AT);

    expect(captureException).toHaveBeenCalledTimes(2);
  });

  it('should ignore a throwing capture', async () => {
    captureException.mockImplementation(() => {
      throw new Error('sentry down');
    });

    await expect(
      reporter.report('cat', new ProviderError('down'), FETCHED_AT),
    ).resolves.toBeUndefined();
  });

  it('should ignore a rejecting flush', async () => {
    flush.mockRejectedValue(new Error('timeout'));

    await expect(
      reporter.report('cat', new ProviderError('down'), FETCHED_AT),
    ).resolves.toBeUndefined();
  });
});
