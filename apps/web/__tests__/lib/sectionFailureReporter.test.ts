import * as Sentry from '@sentry/nextjs';

import { BffShapeError, BffStatusError } from '@/lib/bffErrors';
import {
  createSectionFailureReporter,
  SECTION_REPORT_WINDOW_MS,
  sectionFailureCause,
} from '@/lib/sectionFailureReporter';

jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }));

describe('createSectionFailureReporter', () => {
  let now = 0;
  const report = () => createSectionFailureReporter(() => now);

  beforeEach(() => {
    now = 1_000;
    jest.mocked(Sentry.captureException).mockClear();
  });

  it('should report a section without data per section, with its cause', () => {
    const error = new Error('Exposure could not be fetched from the BFF', {
      cause: new DOMException('The operation timed out.', 'TimeoutError'),
    });
    report()('exposure', error);

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      level: 'error',
      fingerprint: ['section-data-missing', 'exposure'],
      tags: { section: 'exposure', cause: 'api-timeout' },
    });
  });

  it.each([
    ['a timeout', new DOMException('timed out', 'TimeoutError'), 'api-timeout'],
    ['an abort', new DOMException('aborted', 'AbortError'), 'api-timeout'],
    ['a 500', new BffStatusError(500), 'api-status-500'],
    ['an unusable payload', new BffShapeError('shape'), 'api-unexpected-payload'],
    ['an unreachable API', new TypeError('fetch failed'), 'api-unreachable'],
    ['a programming TypeError', new TypeError('x is undefined'), 'unknown'],
    ['anything else', new Error('other'), 'unknown'],
    ['a non-Error', 'text', 'unknown'],
  ])('should name %s', (_, cause, expected) => {
    expect(sectionFailureCause(new Error('read failed', { cause }))).toBe(expected);
  });

  it('should find the cause however deep it is', () => {
    const deep = new Error('a', { cause: new Error('b', { cause: new BffStatusError(503) }) });

    expect(sectionFailureCause(deep)).toBe('api-status-503');
  });

  it('should report a section once within the window', () => {
    const reporter = report();
    reporter('ph', new Error('first'));
    now += SECTION_REPORT_WINDOW_MS - 1;
    reporter('ph', new Error('again'));

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it('should report the section again once the window has passed', () => {
    const reporter = report();
    reporter('ph', new Error('first'));
    now += SECTION_REPORT_WINDOW_MS;
    reporter('ph', new Error('again'));

    expect(Sentry.captureException).toHaveBeenCalledTimes(2);
  });

  it('should throttle each section on its own', () => {
    const reporter = report();
    reporter('ph', new Error('ph down'));
    reporter('heat', new Error('heat down'));

    expect(Sentry.captureException).toHaveBeenCalledTimes(2);
  });
});
