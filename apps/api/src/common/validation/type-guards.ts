import { isIsoCalendarDate } from '../parsing/csv-cells';

/** True for a plain JSON object: neither `null` nor an array. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** True for a number that is neither `NaN` nor an infinity. */
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** True for a string with an ISO 8601 calendar date (`YYYY-MM-DD`) that exists. */
export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && isIsoCalendarDate(value);
}
