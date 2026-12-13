import * as Sentry from '@sentry/nextjs';

import { BffShapeError, BffStatusError } from '@/lib/bffErrors';

/** A failing section is reported at most once per window: 6 hours, like the API's outage group. */
export const SECTION_REPORT_WINDOW_MS = 6 * 60 * 60 * 1000;

const MAX_CAUSE_DEPTH = 10;

function causeOf(error: unknown): string | undefined {
  if (
    error instanceof DOMException &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  ) {
    return 'api-timeout';
  }
  if (error instanceof BffStatusError) {
    return `api-status-${error.status}`;
  }
  if (error instanceof BffShapeError) {
    return 'api-unexpected-payload';
  }
  if (error instanceof TypeError && error.message === 'fetch failed') {
    return 'api-unreachable';
  }
  return undefined;
}

/** Why a section read failed, from the first recognised error in its `cause` chain. */
export function sectionFailureCause(error: unknown): string {
  let current: unknown = error;
  for (let depth = 0; current !== undefined && depth < MAX_CAUSE_DEPTH; depth++) {
    const cause = causeOf(current);
    if (cause !== undefined) {
      return cause;
    }
    current = current instanceof Error ? current.cause : undefined;
  }
  return 'unknown';
}

/**
 * Reports a section rendered without data, at most once per section and window. A degraded page
 * regenerates every few minutes, so an unthrottled sustained failure would exhaust the project's
 * daily event limit. The state lives per server instance and resets on a cold start.
 */
export function createSectionFailureReporter(
  now: () => number = Date.now,
): (section: string, error: unknown) => void {
  const lastReported = new Map<string, number>();

  return (section, error) => {
    const current = now();
    const last = lastReported.get(section);
    if (last !== undefined && current - last < SECTION_REPORT_WINDOW_MS) {
      return;
    }
    lastReported.set(section, current);
    Sentry.captureException(error, {
      level: 'error',
      fingerprint: ['section-data-missing', section],
      tags: { section, cause: sectionFailureCause(error) },
    });
  };
}

export const reportSectionFailure = createSectionFailureReporter();
