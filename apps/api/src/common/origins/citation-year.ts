import type { DataSourceOrigin } from '@eco-metrics/shared';

/** The publication year of an origin: the year in parentheses its citation carries. */
export function citationYear({ citation }: DataSourceOrigin): number {
  const year = /\((\d{4})\)/.exec(citation ?? '')?.[1];
  if (year === undefined) {
    throw new Error(`The citation "${citation}" has no year in parentheses.`);
  }
  return Number(year);
}
