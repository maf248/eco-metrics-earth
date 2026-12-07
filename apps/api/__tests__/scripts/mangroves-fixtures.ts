import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
 * Answers of the Mangrove Atlas API captured once on 2026-12-06 (see
 * `__tests__/fixtures/mangroves/README.md`). `locations.json` is trimmed to four countries, one
 * protected area and the World.
 */

const DIRECTORY = join(__dirname, '..', 'fixtures', 'mangroves');

export const FIXTURE_COUNTRIES = ['AUS', 'BRA', 'IDN', 'ARE'] as const;

export function readFixture<T = unknown>(name: string): T {
  return JSON.parse(readFileSync(join(DIRECTORY, name), 'utf8')) as T;
}

export interface MangroveRows {
  data: Record<string, unknown>[];
}

/** Deep copy so a test may edit an answer without touching the next one. */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

export function countryAnswers(iso: string): { extent: MangroveRows; netChange: MangroveRows } {
  return {
    extent: readFixture<MangroveRows>(`${iso}-habitat_extent.json`),
    netChange: readFixture<MangroveRows>(`${iso}-net_change.json`),
  };
}

export function worldAnswers(): {
  extent: MangroveRows;
  netChange: MangroveRows;
  restoration: unknown;
} {
  return {
    extent: readFixture<MangroveRows>('world-habitat_extent.json'),
    netChange: readFixture<MangroveRows>('world-net_change.json'),
    restoration: readFixture('world-restoration-potential.json'),
  };
}

export function locationsAnswer(): { data: Record<string, unknown>[] } {
  return readFixture('locations.json');
}

/** A crosswalk with the fixture countries. */
export const CROSSWALK = new Map<string, string>([
  ['AUS', 'AU'],
  ['BRA', 'BR'],
  ['IDN', 'ID'],
  ['ARE', 'AE'],
]);
