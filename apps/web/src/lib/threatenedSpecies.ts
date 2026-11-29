import { THREATENED_GROUP_IDS } from '@eco-metrics/shared';
import type { ThreatenedByCountryData, ThreatenedCountry } from '@eco-metrics/shared';

/** What the map and the ranking show: the total of the four groups, or one group. */
export type ThreatenedMeasure = 'total' | (typeof THREATENED_GROUP_IDS)[number];

export const THREATENED_MEASURES: readonly {
  value: ThreatenedMeasure;
  label: string;
}[] = [
  { value: 'total', label: 'Total' },
  { value: 'mammals', label: 'Mammals' },
  { value: 'birds', label: 'Birds' },
  { value: 'fish', label: 'Fish' },
  { value: 'plants', label: 'Plants' },
];

export const DEFAULT_THREATENED_MEASURE: ThreatenedMeasure = 'total';

/**
 * Lower bounds (species) between the five classes of each measure. Fixed, not quantiles, derived
 * from the 2022 distribution of the countries, so a colour means the same count on every load.
 */
export const THREATENED_CLASS_BREAKS: Record<ThreatenedMeasure, readonly number[]> = {
  total: [50, 100, 250, 600],
  mammals: [5, 10, 20, 50],
  birds: [5, 10, 20, 50],
  fish: [10, 25, 60, 150],
  plants: [5, 25, 100, 400],
};

/** The legend labels of the five classes of a measure, low to high. */
export function threatenedClassLabels(measure: ThreatenedMeasure): string[] {
  const breaks = THREATENED_CLASS_BREAKS[measure];
  return [
    `< ${breaks[0]}`,
    ...breaks.slice(1).map((upper, index) => `${breaks[index]}–${upper}`),
    `≥ ${breaks[breaks.length - 1]}`,
  ];
}

/** Index (0 to 4) of the class a count falls in. */
export function threatenedClassIndex(measure: ThreatenedMeasure, value: number): number {
  const breaks = THREATENED_CLASS_BREAKS[measure];
  const index = breaks.findIndex((lower) => value < lower);
  return index === -1 ? breaks.length : index;
}

/**
 * The total of a country: the sum of the four groups, only when all four are reported. A missing
 * group makes the total `null` (it is never a partial sum).
 */
export function sumThreatened(country: ThreatenedCountry): number | null {
  let total = 0;
  for (const id of THREATENED_GROUP_IDS) {
    const value = country[id];
    if (value === null) {
      return null;
    }
    total += value;
  }
  return total;
}

/** The value of a country for a measure; `null` when it is not reported. */
export function readThreatened(
  country: ThreatenedCountry,
  measure: ThreatenedMeasure,
): number | null {
  return measure === 'total' ? sumThreatened(country) : country[measure];
}

export type ThreatenedSortOrder = 'ascending' | 'descending';

export interface ThreatenedSort {
  measure: ThreatenedMeasure;
  order: ThreatenedSortOrder;
}

export const DEFAULT_THREATENED_SORT: ThreatenedSort = {
  measure: DEFAULT_THREATENED_MEASURE,
  order: 'descending',
};

export interface ThreatenedRankingRow {
  /** Competition rank by the sort measure, highest first; `null` without a value. */
  rank: number | null;
  country: ThreatenedCountry;
  total: number | null;
}

const byName = (a: ThreatenedRankingRow, b: ThreatenedRankingRow): number =>
  a.country.name.localeCompare(b.country.name, 'en');

/**
 * Every country with its total and its rank by the sort measure (1 for the highest count). Rows
 * with a value come first in the chosen order, countries without one follow in name order.
 */
export function rankThreatenedCountries(
  data: Pick<ThreatenedByCountryData, 'countries'>,
  { measure, order }: ThreatenedSort = DEFAULT_THREATENED_SORT,
): ThreatenedRankingRow[] {
  const rows: ThreatenedRankingRow[] = data.countries.map((country) => ({
    rank: null,
    country,
    total: sumThreatened(country),
  }));
  const value = (row: ThreatenedRankingRow): number | null => readThreatened(row.country, measure);
  const withValue = rows.filter((row) => value(row) !== null);
  const without = rows.filter((row) => value(row) === null).sort(byName);

  withValue.sort((a, b) => (value(b) as number) - (value(a) as number) || byName(a, b));
  withValue.forEach((row, position) => {
    const previous = withValue[position - 1];
    row.rank = previous && value(previous) === value(row) ? previous.rank : position + 1;
  });
  if (order === 'ascending') {
    withValue.reverse();
  }
  return [...withValue, ...without];
}
