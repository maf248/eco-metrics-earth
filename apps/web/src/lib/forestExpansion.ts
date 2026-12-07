import { formatThousandHectaresValue, formatTwoDecimals } from '@/lib/formatNumber';
import type {
  ForestExpansionData,
  ForestExpansionEntity,
  ForestExpansionPeriod,
} from '@eco-metrics/shared';

/** How many countries the ranking chart draws. */
export const EXPANSION_RANKING_SIZE = 15;

/** Name of the one segment of a country that reports an expansion without its split. */
export const UNSPLIT_EXPANSION_LABEL = 'Expansion (split not reported)';
export const AFFORESTATION_LABEL = 'Afforestation';
export const NATURAL_EXPANSION_LABEL = 'Natural expansion';
export const DEFORESTATION_LABEL = 'Deforestation';

const MILLION = 1_000_000;
const THOUSAND = 1_000;

/** The unit a ranking axis is drawn in: million hectares a year, or thousand when all are small. */
export type ExpansionUnit = 'million' | 'thousand';

export const EXPANSION_UNIT_LABELS: Record<ExpansionUnit, string> = {
  million: 'million hectares per year',
  thousand: 'thousand hectares per year',
};

/** The unit as titles and captions name it: `million hectares a year`. */
export const EXPANSION_UNIT_TITLES: Record<ExpansionUnit, string> = {
  million: 'million hectares a year',
  thousand: 'thousand hectares a year',
};

/**
 * Natural expansion: the expansion that is not afforestation. `null` when either is missing and
 * when the difference is negative (the two come from separate reports): never clamped to zero.
 */
export function naturalExpansion(
  expansion: number | null | undefined,
  afforestation: number | null | undefined,
): number | null {
  if (expansion === null || expansion === undefined) {
    return null;
  }
  if (afforestation === null || afforestation === undefined) {
    return null;
  }
  const difference = expansion - afforestation;
  return difference < 0 ? null : difference;
}

/** The periods of the payload, latest first, for the period select. */
export function expansionPeriodOptions(
  periods: readonly ForestExpansionPeriod[],
): { value: number; label: string }[] {
  return periods.map((period, index) => ({ value: index, label: period.id })).reverse();
}

export type ExpansionSortKey = 'name' | 'expansion' | 'afforestation' | 'natural' | 'deforestation';

export interface ExpansionSort {
  key: ExpansionSortKey;
  order: 'ascending' | 'descending';
}

/** Largest expansion first, the order the chart uses. */
export const DEFAULT_EXPANSION_SORT: ExpansionSort = { key: 'expansion', order: 'descending' };

export interface ExpansionRow {
  code: string;
  iso2: string | null;
  name: string;
  expansion: number;
  afforestation: number | null;
  /** Expansion minus afforestation; `null` when unsplit or negative. */
  natural: number | null;
  deforestation: number | null;
  /** True when the country reports an expansion without an afforestation value. */
  unsplit: boolean;
  /** Competition rank by the sort key (position by name when sorted by name). */
  rank: number;
}

type UnrankedRow = Omit<ExpansionRow, 'rank'>;

function toRow(entity: ForestExpansionEntity, index: number): UnrankedRow | undefined {
  const expansion = entity.expansion[index];
  if (expansion === null || expansion === undefined) {
    return undefined;
  }
  const afforestation = entity.afforestation[index] ?? null;
  return {
    code: entity.code,
    iso2: entity.iso2,
    name: entity.name,
    expansion,
    afforestation,
    natural: naturalExpansion(expansion, afforestation),
    deforestation: entity.deforestation[index] ?? null,
    unsplit: afforestation === null,
  };
}

function compareRows(a: UnrankedRow, b: UnrankedRow, { key, order }: ExpansionSort): number {
  if (key === 'name') {
    return (order === 'ascending' ? 1 : -1) * a.name.localeCompare(b.name, 'en');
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
  return (order === 'ascending' ? 1 : -1) * (left - right) || a.name.localeCompare(b.name, 'en');
}

/**
 * Every country with an expansion value in the period, sorted by the key with a missing value
 * last. A reported zero stays zero. Ranks are competition ranks by the sort key (ties share a
 * rank), `null` values rank after the others.
 */
export function buildExpansionRows(
  entities: readonly ForestExpansionEntity[],
  periodIndex: number,
  sort: ExpansionSort = DEFAULT_EXPANSION_SORT,
): ExpansionRow[] {
  const rows = entities
    .map((entity) => toRow(entity, periodIndex))
    .filter((row): row is UnrankedRow => row !== undefined)
    .sort((a, b) => compareRows(a, b, sort));

  let previous: number | null | undefined;
  let previousRank = 0;
  return rows.map((row, index) => {
    if (sort.key === 'name') {
      return { ...row, rank: index + 1 };
    }
    const value = row[sort.key];
    const rank = value === previous ? previousRank : index + 1;
    previous = value;
    previousRank = rank;
    return { ...row, rank };
  });
}

/** The countries with the largest expansion of the period, largest first. */
export function topExpansionRows(
  entities: readonly ForestExpansionEntity[],
  periodIndex: number,
  size = EXPANSION_RANKING_SIZE,
): ExpansionRow[] {
  return buildExpansionRows(entities, periodIndex, DEFAULT_EXPANSION_SORT).slice(0, size);
}

/** The country with the largest expansion in the latest period, the selector's default. */
export function defaultExpansionCountry(data: ForestExpansionData): string | undefined {
  const latest = data.periods.length - 1;
  return topExpansionRows(data.entities, latest, 1)[0]?.code ?? data.entities[0]?.code;
}

/** Million hectares a year unless every value is below 1 million, then thousand. */
export function expansionUnit(values: readonly (number | null)[]): ExpansionUnit {
  const largest = Math.max(0, ...values.map((value) => value ?? 0));
  return largest >= MILLION ? 'million' : 'thousand';
}

/** The unit of the ranking chart: from the expansion of the countries it draws. */
export function rankingExpansionUnit(
  rows: readonly Pick<ExpansionRow, 'expansion'>[],
): ExpansionUnit {
  return expansionUnit(rows.map(({ expansion }) => expansion));
}

/** The unit of one country's period chart: from its expansion and deforestation. */
export function periodExpansionUnit(
  entity: Pick<ForestExpansionEntity, 'expansion' | 'deforestation'>,
): ExpansionUnit {
  return expansionUnit([...entity.expansion, ...entity.deforestation]);
}

/** Hectares a year in the unit, `null` stays `null`. */
export function scaleExpansion(
  values: readonly (number | null)[],
  unit: ExpansionUnit,
): (number | null)[] {
  const divisor = unit === 'million' ? MILLION : THOUSAND;
  return values.map((value) => (value === null ? null : value / divisor));
}

/** A value in hectares a year in the unit, without its name: `1.25`, `850`, `0.4`. */
export function formatExpansionValue(hectares: number, unit: ExpansionUnit): string {
  return unit === 'million'
    ? formatTwoDecimals(hectares / MILLION)
    : formatThousandHectaresValue(hectares / THOUSAND);
}

export interface CountryPeriodRow {
  period: string;
  expansion: number | null;
  afforestation: number | null;
  natural: number | null;
  deforestation: number | null;
}

/** One country across the periods, in period order, with the derived natural expansion. */
export function buildCountryPeriodRows(
  entity: Pick<ForestExpansionEntity, 'expansion' | 'afforestation' | 'deforestation'>,
  periods: readonly ForestExpansionPeriod[],
): CountryPeriodRow[] {
  return periods.map((period, index) => {
    const expansion = entity.expansion[index] ?? null;
    const afforestation = entity.afforestation[index] ?? null;
    return {
      period: period.id,
      expansion,
      afforestation,
      natural: naturalExpansion(expansion, afforestation),
      deforestation: entity.deforestation[index] ?? null,
    };
  });
}
