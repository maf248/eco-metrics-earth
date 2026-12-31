import { type MetricSeries, WORLD_ENTITY_CODE } from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';

/**
 * The latest year with a World value that had already ended when the provider last updated the
 * data. The provider publishes the year in progress next to the finished ones, and the update
 * date is what tells them apart: the server's own date would call a year complete before its last
 * weeks arrive. Throws `ProviderDataError` when no year qualifies.
 */
export function lastCompleteYear(
  label: string,
  series: readonly MetricSeries[],
  updatedAt: string,
): number {
  const updateYear = new Date(updatedAt).getUTCFullYear();
  const years = (series.find(({ entityCode }) => entityCode === WORLD_ENTITY_CODE)?.points ?? [])
    .filter(({ year, value }) => value !== null && year < updateYear)
    .map(({ year }) => year);
  if (years.length === 0) {
    throw new ProviderDataError(`${label} response has no complete year for World`);
  }
  return Math.max(...years);
}

/** The same series without the years after `endYear`. */
export function upToYear(series: readonly MetricSeries[], endYear: number): MetricSeries[] {
  return series.map((entry) => ({
    ...entry,
    points: entry.points.filter(({ year }) => year <= endYear),
  }));
}
