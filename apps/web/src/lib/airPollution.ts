import { formatOneDecimal } from '@/lib/formatNumber';
import { EXTREME_PM25, WHO_PM25_GUIDELINE, WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { CountryEntity, LifeExpectancyData, Pm25Data } from '@eco-metrics/shared';

export const AIR_QUALITY_INTRO =
  'What is in the air we breathe, what does it cost us, and who is cleaning it up?';

export const PM25_EXPLANATION =
  'PM2.5 means fine particles, such as dust and soot, at least 30 times thinner than a hair: small enough to reach your lungs and blood.';

/** Heading of the PM2.5 section. */
export const AIR_POLLUTION_TITLE = 'How clean is the air?';

/** The two measures of the map and the country card. */
export type AirMeasure = 'pm25' | 'yearsLost';

export const AIR_MEASURE_OPTIONS: { value: AirMeasure; label: string; shortLabel?: string }[] = [
  { value: 'pm25', label: 'PM2.5' },
  { value: 'yearsLost', label: 'Years of life lost', shortLabel: 'Years lost' },
];

export interface AirPlace extends CountryEntity {
  /** Year-aligned from the series' first year; `null` means no value. */
  values: (number | null)[];
}

/** One measure of every place, World first. */
export interface AirMeasureSeries {
  measure: AirMeasure;
  startYear: number;
  endYear: number;
  places: AirPlace[];
}

/** The measures that have data; PM2.5 is always one of them. */
export type AirSeriesByMeasure = Partial<Record<AirMeasure, AirMeasureSeries>> & {
  pm25: AirMeasureSeries;
};

export function pm25Series({ startYear, endYear, entities }: Pm25Data): AirMeasureSeries {
  return {
    measure: 'pm25',
    startYear,
    endYear,
    places: entities.map(({ code, iso2, name, pm25 }) => ({ code, iso2, name, values: pm25 })),
  };
}

export function yearsLostSeries({
  startYear,
  endYear,
  entities,
}: LifeExpectancyData): AirMeasureSeries {
  return {
    measure: 'yearsLost',
    startYear,
    endYear,
    places: entities.map(({ code, iso2, name, yearsLost }) => ({
      code,
      iso2,
      name,
      values: yearsLost,
    })),
  };
}

export function findPlace(series: AirMeasureSeries, code: string): AirPlace | undefined {
  return series.places.find((place) => place.code === code);
}

/** The value of a place in a year; `null` for no place, no value or a year out of range. */
export function valueIn(
  series: AirMeasureSeries,
  place: AirPlace | undefined,
  year: number,
): number | null {
  return place?.values[year - series.startYear] ?? null;
}

/** `2.9 times the WHO guideline`, or what a value at or just above the guideline reads as. */
export function guidelineMultiple(pm25: number): string {
  if (pm25 <= WHO_PM25_GUIDELINE) {
    return 'meets the WHO guideline';
  }
  const multiple = formatOneDecimal(pm25 / WHO_PM25_GUIDELINE);
  return multiple === '1.0'
    ? 'just above the WHO guideline'
    : `${multiple} times the WHO guideline`;
}

const MONTHS_PER_YEAR = 12;

/** Years of life lost in words: `3.5 years`, `9 months`, `less than 1 month`. */
export function lifeLostText(years: number): string {
  const months = Math.round(years * MONTHS_PER_YEAR);
  if (months < 1) {
    return 'less than 1 month';
  }
  if (months < MONTHS_PER_YEAR) {
    return `${months} ${months === 1 ? 'month' : 'months'}`;
  }
  const text = formatOneDecimal(years);
  return text === '1.0' ? '1 year' : `${text} years`;
}

/** Value with its unit, for tooltips, tables and sentences. */
export function formatAirValue(value: number, measure: AirMeasure): string {
  if (measure === 'pm25') {
    return `${formatOneDecimal(value)} µg/m³`;
  }
  return value === 0 ? 'None' : lifeLostText(value);
}

/** What each measure is, under the title of the map. */
export const AIR_MEASURE_NOTES: Record<AirMeasure, string> = {
  pm25: 'Yearly average, in micrograms per cubic meter of air (µg/m³).',
  yearsLost:
    'How much longer people would live on average if human-made pollution met the WHO guideline.',
};

/** Upper bounds of the classes but the last; a PM2.5 value on a bound is in the lower class. */
export const PM25_CLASS_BREAKS = [WHO_PM25_GUIDELINE, 10, 15, 25, EXTREME_PM25] as const;
/** Lower bounds of the classes above "none". */
export const YEARS_LOST_CLASS_BREAKS = [0, 0.5, 1, 2, 3] as const;

export const AIR_CLASS_LABELS: Record<AirMeasure, readonly string[]> = {
  pm25: [
    'Meets guideline (≤ 5)',
    'Slightly above (5–10)',
    'Above (10–15)',
    'High (15–25)',
    'Very high (25–35)',
    'Extreme (> 35)',
  ],
  yearsLost: ['None', '< 0.5 years', '0.5–1', '1–2', '2–3', '≥ 3 years'],
};

interface ClassPiece {
  gt?: number;
  gte?: number;
  lt?: number;
  lte?: number;
}

/** The classes as ECharts visual map pieces, low to high. */
export function airClassPieces(measure: AirMeasure): ClassPiece[] {
  if (measure === 'pm25') {
    const [guideline, ...breaks] = PM25_CLASS_BREAKS;
    return [
      { lte: guideline },
      ...breaks.map((upper, index) => ({ gt: PM25_CLASS_BREAKS[index], lte: upper })),
      { gt: EXTREME_PM25 },
    ];
  }
  const [none, ...breaks] = YEARS_LOST_CLASS_BREAKS;
  return [
    { lte: none },
    ...breaks.map((upper, index) => ({
      ...(index === 0 ? { gt: none } : { gte: YEARS_LOST_CLASS_BREAKS[index] }),
      lt: upper,
    })),
    { gte: YEARS_LOST_CLASS_BREAKS[YEARS_LOST_CLASS_BREAKS.length - 1] },
  ];
}

export type RankingOrder = 'descending' | 'ascending';

export interface AirRankingRow {
  /** Position from the highest value; equal values share a rank. */
  rank: number;
  place: AirPlace;
  value: number;
}

/** Places with a value in `year` (World left out), ranked from the highest value. */
export function rankPlaces(
  series: AirMeasureSeries,
  year: number,
  order: RankingOrder,
): AirRankingRow[] {
  const byName = (a: AirRankingRow, b: AirRankingRow): number =>
    a.place.name.localeCompare(b.place.name, 'en');
  const rows = series.places
    .filter(({ code }) => code !== WORLD_ENTITY_CODE)
    .flatMap((place): AirRankingRow[] => {
      const value = valueIn(series, place, year);
      return value === null ? [] : [{ rank: 0, place, value }];
    })
    .sort((a, b) => b.value - a.value || byName(a, b));
  rows.forEach((row, index) => {
    const previous = rows[index - 1];
    row.rank = previous?.value === row.value ? previous.rank : index + 1;
  });
  return order === 'descending' ? rows : rows.sort((a, b) => a.value - b.value || byName(a, b));
}
