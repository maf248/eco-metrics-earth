import { isIsoDate, isRecord } from './type-guards';

/** Throws from an expression, so a check can read `valid ? value : fail(...)`. */
export function fail(message: string): never {
  throw new Error(message);
}

/** The value as an object, or an error that starts with `name`. */
export function requireRecord(value: unknown, name: string): Record<string, unknown> {
  return isRecord(value) ? value : fail(`${name} is not an object`);
}

/** The value as an array, or an error that starts with `name`. */
export function requireList(value: unknown, name: string): unknown[] {
  return Array.isArray(value) ? value : fail(`${name} is not a list`);
}

/** The value as an ISO 8601 calendar date, or an error that starts with `name`. */
export function requireDate(value: unknown, name: string): string {
  return isIsoDate(value) ? value : fail(`${name} is not a YYYY-MM-DD date`);
}
