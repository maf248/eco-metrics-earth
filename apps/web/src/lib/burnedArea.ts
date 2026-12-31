import { formatOneDecimal, formatTwoDecimals, formatWhole } from '@/lib/formatNumber';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { BurnedAreaData, BurnedAreaEntity } from '@eco-metrics/shared';

/** The two measures of the map, the ranking and the bars. */
export type BurnedMeasure = 'share' | 'area';

export const BURNED_MEASURE_OPTIONS: {
  value: BurnedMeasure;
  label: string;
  shortLabel?: string;
}[] = [
  { value: 'share', label: 'Share of land', shortLabel: '% of land' },
  { value: 'area', label: 'Hectares' },
];

/** What each measure is, under the title of the map. */
export const BURNED_MEASURE_NOTES: Record<BurnedMeasure, string> = {
  share: 'Area burned in the year as a percentage of the land of each place.',
  area: 'Area burned in the year. One hectare is 10,000 square meters.',
};

/** Title of the map (the skeleton in `CATEGORY_SKELETONS` draws a sample of it). */
export function burnedAreaMapTitle(measure: BurnedMeasure, year: number): string {
  return measure === 'share' ? `Share of land burned, ${year}` : `Hectares burned, ${year}`;
}

/**
 * Lower bounds of the classes above the first, fixed so that a color means the same in every
 * year. A value on a bound belongs to the class it opens.
 */
export const BURNED_CLASS_BREAKS: Record<BurnedMeasure, readonly number[]> = {
  share: [0.1, 1, 5, 15],
  area: [10_000, 100_000, 1_000_000, 10_000_000],
};

export const BURNED_CLASS_LABELS: Record<BurnedMeasure, readonly string[]> = {
  share: ['< 0.1%', '0.1–1%', '1–5%', '5–15%', '≥ 15%'],
  area: ['< 10,000', '10,000–100,000', '100,000–1 million', '1–10 million', '≥ 10 million'],
};

interface ClassPiece {
  gte?: number;
  lt?: number;
}

/** The classes as ECharts visual map pieces, low to high. */
export function burnedClassPieces(measure: BurnedMeasure): ClassPiece[] {
  const breaks = BURNED_CLASS_BREAKS[measure];
  return [
    { lt: breaks[0] },
    ...breaks.map((gte, index) =>
      index + 1 < breaks.length ? { gte, lt: breaks[index + 1] } : { gte },
    ),
  ];
}

const MILLION = 1_000_000;
const THOUSAND = 1_000;
/** From this many millions on, a decimal adds nothing. */
const WHOLE_MILLIONS_FROM = 100;

/** A value in millions: `265`, `35.7`, `1.0`. */
export function formatMillions(value: number): string {
  const millions = Math.round((value / MILLION) * 10) / 10;
  return millions >= WHOLE_MILLIONS_FROM
    ? formatWhole(value / MILLION)
    : formatOneDecimal(millions);
}

/** Hectares in words: `265 million hectares`, `396,985 hectares`, `1 hectare`. */
export function formatHectares(value: number): string {
  if (value >= MILLION) {
    return `${formatMillions(value)} million hectares`;
  }
  return `${formatWhole(value)} ${value === 1 ? 'hectare' : 'hectares'}`;
}

/** The unit a chart axis uses for an entity, by its largest value, so labels stay short. */
export interface AreaScale {
  divisor: number;
  unit: string;
}

export function areaScale(values: readonly (number | null)[]): AreaScale {
  const max = values.reduce<number>((highest, value) => Math.max(highest, value ?? 0), 0);
  if (max >= MILLION) {
    return { divisor: MILLION, unit: 'million hectares' };
  }
  return max >= THOUSAND
    ? { divisor: THOUSAND, unit: 'thousand hectares' }
    : { divisor: 1, unit: 'hectares' };
}

/** Values in the unit of a scale; a missing one stays missing. */
export function scaleValues(
  values: readonly (number | null)[],
  { divisor }: AreaScale,
): (number | null)[] {
  return values.map((value) => (value === null ? null : value / divisor));
}

/**
 * A share of land with its unit. The payload rounds it to two decimals, so a small fire in a
 * large place arrives as 0: the hectares tell it apart from a year without fires.
 */
export function formatBurnedShare(share: number, area: number | null): string {
  return share === 0 && area !== null && area > 0 ? '< 0.01%' : `${formatTwoDecimals(share)}%`;
}

/** Both measures of a place in one year; `null` for no value or a year out of range. */
export interface BurnedYear {
  area: number | null;
  share: number | null;
}

export function burnedIn(
  { startYear }: Pick<BurnedAreaData, 'startYear'>,
  entity: Pick<BurnedAreaEntity, 'area' | 'share'>,
  year: number,
): BurnedYear {
  const index = year - startYear;
  return { area: entity.area[index] ?? null, share: entity.share[index] ?? null };
}

/** `Spain, 2025: 396,985 hectares burned, 0.79% of its land.` */
export function burnedPlaceSentence(
  name: string,
  year: number,
  { area, share }: BurnedYear,
): string {
  if (area === null) {
    return `${name}, ${year}: no data.`;
  }
  const ofItsLand = share === null ? '' : `, ${formatBurnedShare(share, area)} of its land`;
  return `${name}, ${year}: ${formatHectares(area)} burned${ofItsLand}.`;
}

export type RankingOrder = 'descending' | 'ascending';

export interface BurnedRankingRow {
  /** Position from the highest value; equal values share a rank. */
  rank: number;
  entity: BurnedAreaEntity;
  value: number;
  /** The value as the table prints it. */
  text: string;
}

/** Places with a value in `year` (World left out), ranked from the highest value. */
export function rankBurnedPlaces(
  data: Pick<BurnedAreaData, 'startYear' | 'entities'>,
  measure: BurnedMeasure,
  year: number,
  order: RankingOrder,
): BurnedRankingRow[] {
  const byName = (a: BurnedRankingRow, b: BurnedRankingRow): number =>
    a.entity.name.localeCompare(b.entity.name, 'en');
  const rows = data.entities
    .filter(({ code }) => code !== WORLD_ENTITY_CODE)
    .flatMap((entity): BurnedRankingRow[] => {
      const burned = burnedIn(data, entity, year);
      const value = burned[measure];
      if (value === null) {
        return [];
      }
      const text = measure === 'share' ? formatBurnedShare(value, burned.area) : formatWhole(value);
      return [{ rank: 0, entity, value, text }];
    })
    .sort((a, b) => b.value - a.value || byName(a, b));
  rows.forEach((row, index) => {
    const previous = rows[index - 1];
    row.rank = previous?.value === row.value ? previous.rank : index + 1;
  });
  return order === 'descending' ? rows : rows.sort((a, b) => a.value - b.value || byName(a, b));
}
