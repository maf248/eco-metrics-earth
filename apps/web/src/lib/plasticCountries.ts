import { formatOneDecimal, formatTwoDecimals, formatWhole } from '@/lib/formatNumber';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { PlasticCountriesData, PlasticCountryEntity } from '@eco-metrics/shared';

export type PlasticMapMeasure = 'perCapita' | 'total';

/**
 * Upper bounds of the first four of the five fixed classes (the fifth is open): per person in kg,
 * total in tonnes. Chosen from the distribution of the 2020 values, which is bimodal: countries
 * that manage their waste emit under 1 kg per person, the rest 5 to 25. A colour means the same
 * value for every visitor, so the breaks are not quantiles.
 */
export const PLASTIC_MAP_CLASS_BREAKS: Record<PlasticMapMeasure, readonly number[]> = {
  perCapita: [1, 5, 10, 15],
  total: [10_000, 100_000, 500_000, 1_000_000],
};

export const PLASTIC_MAP_CLASS_LABELS: Record<PlasticMapMeasure, readonly string[]> = {
  perCapita: ['< 1 kg', '1–5 kg', '5–10 kg', '10–15 kg', '≥ 15 kg'],
  total: ['< 10\u00a0kt', '10–100\u00a0kt', '100–500\u00a0kt', '0.5–1\u00a0Mt', '≥ 1\u00a0Mt'],
};

export const PLASTIC_MEASURE_OPTIONS: { value: PlasticMapMeasure; label: string }[] = [
  { value: 'perCapita', label: 'Per person' },
  { value: 'total', label: 'Total' },
];

export const PLASTIC_MEASURE_LABELS: Record<PlasticMapMeasure, string> = {
  perCapita: 'Plastic pollution per person (kg)',
  total: 'Total plastic pollution',
};

/** Index (0 to 4) of the class of a value; a value on a break belongs to the higher class. */
export function plasticClassIndex(measure: PlasticMapMeasure, value: number): number {
  const breaks = PLASTIC_MAP_CLASS_BREAKS[measure];
  const index = breaks.findIndex((upper) => value < upper);
  return index === -1 ? breaks.length : index;
}

/** Tonnes as text: `9.28 Mt`, `850 kt`, `640 t`. */
export function formatTonnes(value: number): string {
  if (value >= 1_000_000) {
    return `${formatTwoDecimals(value / 1_000_000)}\u00a0Mt`;
  }
  if (value >= 1_000) {
    return `${formatWhole(value / 1_000)}\u00a0kt`;
  }
  return `${formatWhole(value)}\u00a0t`;
}

/** Kilograms per person: two decimals below 10 kg, one from there. */
export function formatKgPerPerson(value: number): string {
  if (value >= 10) {
    return formatOneDecimal(value);
  }
  return formatTwoDecimals(value);
}

export type PlasticSortKey = 'name' | PlasticMapMeasure | 'wastePerCapita';

export interface PlasticSort {
  key: PlasticSortKey;
  order: 'ascending' | 'descending';
}

/** The sort a measure starts from: highest first. */
export function defaultPlasticSort(measure: PlasticMapMeasure): PlasticSort {
  return { key: measure, order: 'descending' };
}

export interface PlasticRankingRow extends PlasticCountryEntity {
  /** Position by the sort key, `null` for a row without a value in a numeric sort. */
  rank: number | null;
}

/**
 * Countries (World excluded) sorted by the key, a missing value always last. The rank is the
 * competition rank by a numeric key (ties share a rank) and the position by name.
 */
export function sortPlasticRows(
  entities: readonly PlasticCountryEntity[],
  { key, order }: PlasticSort,
): PlasticRankingRow[] {
  const countries = entities.filter(({ code }) => code !== WORLD_ENTITY_CODE);
  const direction = order === 'ascending' ? 1 : -1;
  const sorted = [...countries].sort((a, b) => {
    if (key === 'name') {
      return direction * a.name.localeCompare(b.name, 'en');
    }
    const left = a[key];
    const right = b[key];
    if (left === null && right === null) {
      return a.name.localeCompare(b.name, 'en');
    }
    if (left === null) {
      return 1;
    }
    if (right === null) {
      return -1;
    }
    return direction * (left - right) || a.name.localeCompare(b.name, 'en');
  });

  let previous: number | null = null;
  let previousRank = 0;
  return sorted.map((entity, index) => {
    if (key === 'name') {
      return { ...entity, rank: index + 1 };
    }
    const value = entity[key];
    if (value === null) {
      return { ...entity, rank: null };
    }
    const rank = value === previous ? previousRank : index + 1;
    previous = value;
    previousRank = rank;
    return { ...entity, rank };
  });
}

export interface WorldNote {
  /** Whole Mt of the World total. */
  totalMt: string;
  year: number;
  /** Whole percent of the total burned in the open. */
  burnedShare: string;
}

/** The figures of the note under the map: the World total and the open burning share. */
export function deriveWorldNote(data: PlasticCountriesData): WorldNote | undefined {
  const world = data.entities.find(({ code }) => code === WORLD_ENTITY_CODE);
  if (!world || world.total === null) {
    return undefined;
  }
  return {
    totalMt: formatWhole(world.total / 1_000_000),
    year: data.year,
    burnedShare: `${Math.round(data.openBurningShare * 100)}%`,
  };
}
