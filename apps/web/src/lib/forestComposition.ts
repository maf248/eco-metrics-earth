import { formatThousandHectaresValue, MINUS_SIGN } from '@/lib/formatNumber';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { ForestCompositionData, ForestCompositionEntity } from '@eco-metrics/shared';

/** The two measures of the composition chart: the area, or each category's share of the two. */
export type CompositionMeasure = 'area' | 'share';

/** The unit an area is shown in: million hectares, or thousand for an entity under 1 million. */
export type CompositionUnit = 'million' | 'thousand';

export const COMPOSITION_UNIT_LABELS: Record<CompositionUnit, string> = {
  million: 'million hectares',
  thousand: 'thousand hectares',
};

export const COMPOSITION_MEASURE_OPTIONS: { value: CompositionMeasure; label: string }[] = [
  { value: 'area', label: 'Area' },
  { value: 'share', label: '% of forest' },
];

const MILLION = 1_000_000;
const THOUSAND = 1_000;
const LOCALE = 'en-US';

/** The World entity of the payload, or `undefined`. */
export function findCompositionWorld(
  data: Pick<ForestCompositionData, 'entities'>,
): ForestCompositionEntity | undefined {
  return data.entities.find(({ code }) => code === WORLD_ENTITY_CODE);
}

/** Planted plus naturally regenerating forest of a year, `null` unless both are present. */
export function compositionTotal(
  entity: Pick<ForestCompositionEntity, 'planted' | 'natural'>,
  index: number,
): number | null {
  const planted = entity.planted[index];
  const natural = entity.natural[index];
  return planted === null || natural === null || planted === undefined || natural === undefined
    ? null
    : planted + natural;
}

/** Million hectares when the entity ever reaches 1 million hectares, otherwise thousand. */
export function compositionUnit(
  entity: Pick<ForestCompositionEntity, 'planted' | 'natural'>,
): CompositionUnit {
  const largest = Math.max(
    0,
    ...entity.planted.map((_, index) => compositionTotal(entity, index) ?? 0),
  );
  return largest >= MILLION ? 'million' : 'thousand';
}

/** Hectares in the chosen unit; `null` stays `null` (a gap, never a zero). */
export function scaleHectares(values: readonly (number | null)[], unit: CompositionUnit) {
  const divisor = unit === 'million' ? MILLION : THOUSAND;
  return values.map((value) => (value === null ? null : value / divisor));
}

/**
 * Decimals of an area in million hectares: none from 100, one from 10, two from 1, three below
 * (`4,140`, `314.4`, `5.00`, `0.087`), so a small area keeps its precision.
 */
function megahectareDigits(value: number): number {
  const magnitude = Math.abs(value);
  if (magnitude >= 100) return 0;
  if (magnitude >= 10) return 1;
  if (magnitude >= 1) return 2;
  return 3;
}

/** Million hectares from a value in hectares: `3,824`, `314.4`, `5.00`, `0.087`. */
export function formatMegahectares(hectares: number): string {
  const value = hectares / MILLION;
  const digits = megahectareDigits(value);
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Thousand hectares from a value in hectares: `66`, `1,250`, and `0.4` below 10. */
export function formatThousandHectares(hectares: number): string {
  return formatThousandHectaresValue(hectares / THOUSAND);
}

/** An area in hectares in the given unit, without the unit name. */
export function formatCompositionArea(hectares: number, unit: CompositionUnit): string {
  return unit === 'million' ? formatMegahectares(hectares) : formatThousandHectares(hectares);
}

const shareFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** A share in percent with one decimal: `7.0%`. */
export function formatCompositionShare(value: number): string {
  return `${shareFormatter.format(value)}%`;
}

/** Planted forest as a percent of planted plus natural; `null` unless both exist and the sum is positive. */
export function plantedShare(planted: number | null, natural: number | null): number | null {
  if (planted === null || natural === null) {
    return null;
  }
  const total = planted + natural;
  return total > 0 ? (planted / total) * 100 : null;
}

/** The share of each category per year; they add to 100 in every year that has values. */
export function compositionShares(entity: Pick<ForestCompositionEntity, 'planted' | 'natural'>): {
  planted: (number | null)[];
  natural: (number | null)[];
} {
  const planted = entity.planted.map((value, index) =>
    plantedShare(value, entity.natural[index] ?? null),
  );
  return { planted, natural: planted.map((share) => (share === null ? null : 100 - share)) };
}

export interface PlantedGrowth {
  firstYear: number;
  lastYear: number;
  firstHectares: number;
  lastHectares: number;
  /** Signed whole percent text of the growth, `+64%`. */
  percentText: string;
  /** The growth in percent, unrounded. */
  percent: number;
}

/**
 * The growth of the planted area between the first and the last year with a value, or
 * `undefined` with fewer than two such years or a first area of zero.
 */
export function derivePlantedGrowth(
  entity: Pick<ForestCompositionEntity, 'planted'> | undefined,
  startYear: number,
): PlantedGrowth | undefined {
  if (!entity) {
    return undefined;
  }
  const present = entity.planted
    .map((value, index) => ({ value, year: startYear + index }))
    .filter((item): item is { value: number; year: number } => item.value !== null);
  if (present.length < 2) {
    return undefined;
  }
  const first = present[0];
  const last = present[present.length - 1];
  if (first.value <= 0) {
    return undefined;
  }
  const percent = (last.value / first.value - 1) * 100;
  const rounded = Math.round(percent);
  const text = `${Math.abs(rounded)}%`;
  return {
    firstYear: first.year,
    lastYear: last.year,
    firstHectares: first.value,
    lastHectares: last.value,
    percent,
    percentText: rounded > 0 ? `+${text}` : rounded < 0 ? `${MINUS_SIGN}${text}` : text,
  };
}
