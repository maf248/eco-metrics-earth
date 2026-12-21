import {
  formatAnomaly,
  formatOneDecimal,
  formatSignedWhole,
  formatTwoDecimals,
} from '@/lib/formatNumber';
import { linearSlope, mean, quadraticAcceleration, type YearValue } from '@/lib/leastSquares';
import type {
  DataSourceOrigin,
  OceanHeatContentData,
  OceanPhData,
  OceanSeaLevelData,
  OceanSstAnomalyData,
  OceanSstDailyData,
} from '@eco-metrics/shared';

// A fixed locale, so server and client render identical text (no hydration mismatch).
const LOCALE = 'en-US';

const temperatureFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const phFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dayFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const longDayFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const monthFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const MONTHS_PER_YEAR = 12;
/** The World entity of the annual anomaly payload. */
const WORLD_CODE = 'OWID_WRL';

const utc = (isoDate: string): Date => new Date(`${isoDate}T00:00:00Z`);
const yearOf = (isoDate: string): number => Number(isoDate.slice(0, 4));

/** Absolute temperature with two decimals: `20.88`. */
export function formatTemperature(value: number): string {
  return temperatureFormatter.format(value);
}

/**
 * An ISO calendar date as `22 Nov 2026` (or `22 November 2026` with `monthStyle` `long`), read in
 * UTC (no timezone drift).
 */
export function formatDayMonthYear(
  isoDate: string,
  monthStyle: 'short' | 'long' = 'short',
): string {
  const formatter = monthStyle === 'long' ? longDayFormatter : dayFormatter;
  const parts = formatter.formatToParts(utc(isoDate));
  const part = (type: string): string => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}`;
}

/** An ISO calendar date as its month and year, in UTC: `February 2025`. */
export function formatMonthYear(isoDate: string): string {
  return monthFormatter.format(utc(isoDate));
}

/** A dated value ready to print. */
interface DatedText {
  date: string;
  dateText: string;
}

export interface SstFigure {
  latest: DatedText & { sst: string; anomaly: string; preliminary: boolean };
  /** The daily record, or `undefined` when the latest day is the record itself. */
  record?: DatedText & { sst: string };
}

/**
 * The latest daily sea surface temperature with its signed anomaly and the daily record of the
 * series. Pure, so server and client agree.
 */
export function deriveSstFigure({
  latest,
  record,
}: Pick<OceanSstDailyData, 'latest' | 'record'>): SstFigure {
  return {
    latest: {
      date: latest.date,
      dateText: formatDayMonthYear(latest.date),
      sst: formatTemperature(latest.sst),
      anomaly: formatAnomaly(latest.anomaly),
      preliminary: latest.status === 'preliminary',
    },
    record:
      record.date === latest.date
        ? undefined
        : {
            date: record.date,
            dateText: formatDayMonthYear(record.date),
            sst: formatTemperature(record.sst),
          },
  };
}

export interface WarmingFigure {
  /** The last year with a World value, and that value, signed. */
  year: number;
  anomaly: string;
  /** First year with a World value. */
  firstYear: number;
  /** The warmest year, or `undefined` when it is `year` itself. */
  warmest?: { year: number; anomaly: string };
}

/**
 * The World's latest annual sea surface temperature anomaly and the warmest year of the series
 * (a tie names the most recent year). `undefined` when the World has no value.
 */
export function deriveWarmingFigure(
  data: Pick<OceanSstAnomalyData, 'startYear' | 'regions'>,
): WarmingFigure | undefined {
  const world = data.regions.find(({ code }) => code === WORLD_CODE);
  const present = (world?.mean ?? [])
    .map((value, index) => ({ year: data.startYear + index, value }))
    .filter((entry): entry is { year: number; value: number } => entry.value !== null);
  if (present.length === 0) {
    return undefined;
  }

  const last = present[present.length - 1];
  const warmest = present.reduce((best, entry) => (entry.value >= best.value ? entry : best));
  return {
    year: last.year,
    anomaly: formatAnomaly(last.value),
    firstYear: present[0].year,
    warmest:
      warmest.year === last.year
        ? undefined
        : { year: warmest.year, anomaly: formatAnomaly(warmest.value) },
  };
}

export interface SeaLevelRise {
  /** The first and the last complete calendar years of the record. */
  firstYear: number;
  lastYear: number;
  /** Average of the last year minus average of the first one, whole millimetres. */
  changeMm: number;
  /** The same change in whole centimetres, signed: `+10`. */
  changeCmText: string;
}

/**
 * The average sea level of every complete calendar year, in order. A year is complete when some
 * mission observed each of its 12 months, and its average is the mean of its monthly means, so a
 * month with more observations (or with two missions) does not weigh more than the others.
 */
function completeYearAverages(missions: OceanSeaLevelData['missions']): YearValue[] {
  const valuesByMonth = new Map<string, number[]>();
  for (const { dates, values } of missions) {
    dates.forEach((date, index) => {
      const month = date.slice(0, 7);
      valuesByMonth.set(month, [...(valuesByMonth.get(month) ?? []), values[index]]);
    });
  }

  const monthlyMeansByYear = new Map<number, number[]>();
  for (const [month, values] of valuesByMonth) {
    const year = yearOf(month);
    monthlyMeansByYear.set(year, [...(monthlyMeansByYear.get(year) ?? []), mean(values)]);
  }

  return [...monthlyMeansByYear]
    .filter(([, monthlyMeans]) => monthlyMeans.length === MONTHS_PER_YEAR)
    .map(([year, monthlyMeans]) => ({ year, value: mean(monthlyMeans) }))
    .sort((a, b) => a.year - b.year);
}

/**
 * The change in global mean sea level between the averages of the first and the last complete
 * years of the record, so that no single observation sets it. `undefined` without two of them.
 */
export function deriveSeaLevelRise({
  missions,
}: Pick<OceanSeaLevelData, 'missions'>): SeaLevelRise | undefined {
  const years = completeYearAverages(missions);
  if (years.length < 2) {
    return undefined;
  }

  const first = years[0];
  const last = years[years.length - 1];
  const changeMm = Math.round(last.value - first.value);
  return {
    firstYear: first.year,
    lastYear: last.year,
    changeMm,
    changeCmText: formatSignedWhole(Math.round(changeMm / 10)),
  };
}

/** Length of each period the sea level pace compares. */
const PACE_YEARS = 10;

interface PacePeriod {
  startYear: number;
  endYear: number;
  /** Average rise in millimetres per year, and its text with one decimal: `2.7`. */
  rate: number;
  rateText: string;
}

export interface SeaLevelPace {
  early: PacePeriod;
  late: PacePeriod;
  /** Millimetres per year gained each year, with two decimals: `0.08`. */
  accelerationText: string;
}

/** The pace over some consecutive years, or `undefined` when one is missing. */
function pacePeriod(years: readonly YearValue[]): PacePeriod | undefined {
  const startYear = years[0].year;
  const endYear = years[years.length - 1].year;
  if (endYear - startYear !== years.length - 1) {
    return undefined;
  }

  const rate = linearSlope(years);
  return { startYear, endYear, rate, rateText: formatOneDecimal(rate) };
}

/**
 * The pace of the sea level rise in the first and the last ten complete years of the record, and its
 * acceleration over all of them. `undefined` when the periods overlap or miss a year, or when the
 * decimals shown would not back the claim that the sea is rising faster.
 */
export function deriveSeaLevelPace({
  missions,
}: Pick<OceanSeaLevelData, 'missions'>): SeaLevelPace | undefined {
  const years = completeYearAverages(missions);
  if (years.length < 2 * PACE_YEARS) {
    return undefined;
  }

  const early = pacePeriod(years.slice(0, PACE_YEARS));
  const late = pacePeriod(years.slice(-PACE_YEARS));
  if (!early || !late) {
    return undefined;
  }

  const acceleration = quadraticAcceleration(years);
  const earlyTenths = Math.round(early.rate * 10);
  const speedsUp =
    earlyTenths > 0 &&
    Math.round(late.rate * 10) > earlyTenths &&
    Math.round(acceleration * 100) > 0;
  if (!speedsUp) {
    return undefined;
  }

  return { early, late, accelerationText: formatTwoDecimals(acceleration) };
}

/** Where the two heat periods meet: NOAA's 0–2000 m values are five-year averages before it. */
const HEAT_PACE_SPLIT_YEAR = 2005;
/** The smallest multiple worth a headline: "more than twice as fast". */
const MIN_HEAT_MULTIPLE = 2;

export interface OceanHeatPace {
  /** First year of the series, and the year the two periods meet. */
  firstYear: number;
  splitYear: number;
  /** The largest whole number the ratio between the two paces exceeds. */
  multiple: number;
  /** Reads after "more than": `twice as fast`, `3 times as fast`. */
  multipleText: string;
  /** The year with the most heat (a tie names the most recent year). */
  recordYear: number;
  /** Producer of the series, to credit it. */
  origin: DataSourceOrigin;
}

/**
 * How many times as fast the ocean has gained heat since 2005 as before, from the NOAA series at
 * 0–2000 m, the only one still updated. `undefined` without that series or its credit, or when it is
 * not more than twice as fast.
 */
export function deriveOceanHeatPace({
  startYear,
  depths,
  origins,
}: Pick<OceanHeatContentData, 'startYear' | 'depths' | 'origins'>): OceanHeatPace | undefined {
  const values = depths
    .find(({ id }) => id === '2000m')
    ?.sources.find(({ id }) => id === 'noaa')?.values;
  const present = (values ?? [])
    .map((value, index) => ({ year: startYear + index, value }))
    .filter((entry): entry is YearValue => entry.value !== null);
  const split = present.find(({ year }) => year === HEAT_PACE_SPLIT_YEAR);
  const origin = origins.find(({ producer }) => producer.startsWith('NOAA'));
  if (!split || !origin) {
    return undefined;
  }

  const first = present[0];
  const last = present[present.length - 1];
  if (first === split || last === split) {
    return undefined;
  }

  const rate = (from: YearValue, to: YearValue): number =>
    (to.value - from.value) / (to.year - from.year);
  const before = rate(first, split);
  // The largest whole number strictly below the ratio, so "more than" always holds.
  const multiple = before > 0 ? Math.ceil(rate(split, last) / before) - 1 : 0;
  if (multiple < MIN_HEAT_MULTIPLE) {
    return undefined;
  }

  return {
    firstYear: first.year,
    splitYear: split.year,
    multiple,
    multipleText: multiple === 2 ? 'twice as fast' : `${multiple} times as fast`,
    recordYear: present.reduce((best, entry) => (entry.value >= best.value ? entry : best)).year,
    origin,
  };
}

export interface AcidityFigure {
  /** Change in hydrogen ion concentration, signed whole percent: `+17`. */
  percentText: string;
  /** `true` when the water became more acidic (pH fell). */
  moreAcidic: boolean;
  first: { year: number; ph: string };
  latest: { year: number; ph: string };
}

/**
 * The change in acidity between the first and the latest yearly pH averages. pH is the negative
 * decimal logarithm of the hydrogen ion concentration, so a fall of `d` multiplies it by `10^d`.
 * `undefined` when there is no yearly average.
 */
export function deriveAcidityFigure({
  dates,
  yearlyAverage,
}: Pick<OceanPhData, 'dates' | 'yearlyAverage'>): AcidityFigure | undefined {
  const present = yearlyAverage
    .map((value, index) => ({ date: dates[index], value }))
    .filter((entry): entry is { date: string; value: number } => entry.value !== null);
  if (present.length === 0) {
    return undefined;
  }

  const first = present[0];
  const latest = present[present.length - 1];
  const percent = Math.round((10 ** (first.value - latest.value) - 1) * 100);
  return {
    percentText: formatSignedWhole(percent),
    moreAcidic: latest.value < first.value,
    first: { year: yearOf(first.date), ph: phFormatter.format(first.value) },
    latest: { year: yearOf(latest.date), ph: phFormatter.format(latest.value) },
  };
}
