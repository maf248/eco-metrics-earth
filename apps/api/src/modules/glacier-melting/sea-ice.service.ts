import { Injectable } from '@nestjs/common';

import {
  SEA_ICE_HEMISPHERE_IDS,
  type SeaIceData,
  type SeaIceDay,
  type SeaIceHemisphere,
  type SeaIceHemisphereId,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import { roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import {
  NsidcClient,
  type NsidcHemisphereSeries,
  type NsidcSeaIce,
} from '../providers/nsidc/nsidc-client.service';
import { NsidcStatus } from '../providers/nsidc/nsidc-status';
import { NSIDC_ORIGIN } from '../providers/nsidc/nsidc.constants';
import type { NsidcDailyRow } from '../providers/nsidc/nsidc.parser';

import {
  GLACIER_MELTING_CATEGORY,
  GLACIER_MELTING_SNAPSHOT_KEYS,
  SEA_ICE_DECIMALS,
  SEA_ICE_RECENT_DAYS,
  SEA_ICE_SEPTEMBER_MIN_VALUES,
  SEA_ICE_SLOTS,
  SEA_ICE_UNIT,
} from './glacier-melting.constants';

export interface SeaIceResult {
  data: SeaIceData;
  /** Time of the download: the files have no timestamp of their own. */
  lastUpdated: string;
}

const LABEL = 'Sea ice';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Cumulative days before each month in a leap year: slot of `month`-`day` is `offset + day - 1`. */
const LEAP_YEAR_MONTH_OFFSETS = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335] as const;

/** Slot of an ISO date: 1 March is the same slot in every year, 29 February has its own. */
function slotOf(date: string): number {
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  return LEAP_YEAR_MONTH_OFFSETS[month - 1] + day - 1;
}

/**
 * Index of the climatology `DOY` row (0-based) of an ISO date, which is the date's own day of the
 * year in its own year.
 *
 * Leap-year check (verified 2 December 2026 against the Sea Ice Index v4 user guide and the data):
 * the user guide says the climatology is calculated per day of the year (`DOY`) over 1981-2010 and
 * that "DOY 60 corresponds to February 29 in a leap year, but to March 1 in other years". So `DOY`
 * is the plain day of the year, not the n-th day of a leap year. On the data, the mean of the
 * common years 1989-2010 by day of the year fits `DOY` n (rmse 0.27 / 0.06 million km2, Arctic /
 * Antarctic) better than `DOY` n + 1 or n - 1. Reading `DOY` n as the n-th day of a leap year would
 * therefore shift every common year by one day after February, which is up to 0.17 (Arctic) and
 * 0.26 (Antarctic) million km2 in a day, not the 0.05 first assumed.
 */
function climatologyIndexOfDate(date: string): number {
  const year = Number(date.slice(0, 4));
  const dayOfYear = (Date.parse(`${date}T00:00:00.000Z`) - Date.UTC(year, 0, 1)) / DAY_MS + 1;
  return dayOfYear - 1;
}

/**
 * Index of the climatology `DOY` row (0-based) shown in a calendar-day slot. A slot is a day of
 * a leap year, and a slot is filled by the years that have that day, so the row is the one of a
 * common year (24 of the 30 baseline years): from 1 March the slot of day n of a leap year takes
 * `DOY` n - 1. The slot of 29 February takes `DOY` 60, which is its own day in a leap year and
 * the same row as 1 March. `DOY` 366 (1 January of the next year, or 31 December in a leap
 * year) is not shown. A leap year's chart line is then at most one day off after February, which
 * is the smaller error.
 */
function climatologyIndexOfSlot(slot: number): number {
  return slot <= 59 ? slot : slot - 1;
}

function dayOf(row: NsidcDailyRow, climatology: number[]): SeaIceDay {
  return {
    date: row.date,
    extent: row.extent,
    climatology: climatology[climatologyIndexOfDate(row.date)],
  };
}

function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}

function monthOf(date: string): number {
  return Number(date.slice(5, 7));
}

/** First day of the 90-day window that ends on `latestDate`. */
function recentStart(latestDate: string): string {
  return new Date(Date.parse(`${latestDate}T00:00:00.000Z`) - (SEA_ICE_RECENT_DAYS - 1) * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

function buildAnnual(
  rows: NsidcDailyRow[],
  latestDate: string,
  hemisphere: SeaIceHemisphereId,
): SeaIceHemisphere['annual'] {
  const byYear = new Map<number, { months: Set<number>; minimum: number; maximum: number }>();
  for (const { date, extent } of rows) {
    const year = yearOf(date);
    const seen = byYear.get(year) ?? {
      months: new Set<number>(),
      minimum: extent,
      maximum: extent,
    };
    seen.months.add(monthOf(date));
    seen.minimum = Math.min(seen.minimum, extent);
    seen.maximum = Math.max(seen.maximum, extent);
    byYear.set(year, seen);
  }

  // A year is complete when every month has an observation and it is not the year still in progress.
  const latestYear = yearOf(latestDate);
  const complete = [...byYear]
    .filter(
      ([year, { months }]) =>
        months.size === 12 && (year < latestYear || latestDate === `${year}-12-31`),
    )
    .map(([year]) => year);
  if (complete.length === 0) {
    throw new ProviderDataError(`${LABEL} ${hemisphere} series has no complete year`);
  }

  const startYear = Math.min(...complete);
  const endYear = Math.max(...complete);
  const years = Array.from({ length: endYear - startYear + 1 }, (_, index) => startYear + index);
  const pick = (year: number, key: 'minimum' | 'maximum'): number | null =>
    complete.includes(year) ? (byYear.get(year)?.[key] ?? null) : null;

  return {
    startYear,
    endYear,
    minimum: years.map((year) => pick(year, 'minimum')),
    maximum: years.map((year) => pick(year, 'maximum')),
  };
}

function buildSeptember(
  rows: NsidcDailyRow[],
  latestDate: string,
  startYear: number,
  endYear: number,
): SeaIceHemisphere['september'] {
  const sums = new Map<number, { sum: number; count: number }>();
  for (const { date, extent } of rows) {
    if (monthOf(date) === 9) {
      const year = yearOf(date);
      const seen = sums.get(year) ?? { sum: 0, count: 0 };
      sums.set(year, { sum: seen.sum + extent, count: seen.count + 1 });
    }
  }

  return {
    startYear,
    endYear,
    mean: Array.from({ length: endYear - startYear + 1 }, (_, index) => {
      const year = startYear + index;
      const seen = sums.get(year);
      // The month is complete once the series reaches October.
      return seen !== undefined &&
        latestDate > `${year}-09-30` &&
        seen.count >= SEA_ICE_SEPTEMBER_MIN_VALUES
        ? roundTo(seen.sum / seen.count, SEA_ICE_DECIMALS)
        : null;
    }),
  };
}

function buildHemisphere(
  id: SeaIceHemisphereId,
  { daily, climatology }: NsidcHemisphereSeries,
  startYear: number,
  endYear: number,
): SeaIceHemisphere {
  const years = Array.from({ length: endYear - startYear + 1 }, (_, index) => ({
    year: startYear + index,
    values: new Array<number | null>(SEA_ICE_SLOTS).fill(null),
  }));

  let record = daily[0];
  for (const row of daily) {
    years[yearOf(row.date) - startYear].values[slotOf(row.date)] = row.extent;
    // `<=` keeps the most recent date on a tie (rows ascend by date).
    if (row.extent <= record.extent) {
      record = row;
    }
  }

  const latest = daily[daily.length - 1];
  const start = recentStart(latest.date);

  return {
    id,
    years,
    climatology: Array.from(
      { length: SEA_ICE_SLOTS },
      (_, slot) => climatology[climatologyIndexOfSlot(slot)],
    ),
    latest: dayOf(latest, climatology),
    record: dayOf(record, climatology),
    recent: daily.filter(({ date }) => date >= start).map((row) => dayOf(row, climatology)),
    annual: buildAnnual(daily, latest.date, id),
    september: buildSeptember(daily, latest.date, startYear, endYear),
  };
}

/**
 * Pure reduction of the Sea Ice Index files to the calendar-day-aligned payload, per hemisphere:
 * one 366-slot array per year (nothing interpolated, `null` for a day without an observation), the
 * climatology in the same slots, the latest day, the record low (a tie names the most recent
 * date), the last 90 days, the minimum and maximum of every complete year and the September
 * means. "Current year" is the year of the latest observation, never the clock.
 */
export function buildSeaIceData(seaIce: NsidcSeaIce): SeaIceResult {
  const series = SEA_ICE_HEMISPHERE_IDS.map((id) => seaIce.hemispheres[id]);
  const firstDates = series.map(({ daily }) => daily[0].date).sort();
  const lastDates = series.map(({ daily }) => daily[daily.length - 1].date).sort();
  const startYear = yearOf(firstDates[0]);
  const latestDate = lastDates[lastDates.length - 1];
  const endYear = yearOf(latestDate);

  return {
    data: {
      unit: SEA_ICE_UNIT,
      baseline: { ...seaIce.baseline },
      startYear,
      endYear,
      latestDate,
      hemispheres: SEA_ICE_HEMISPHERE_IDS.map((id, index) =>
        buildHemisphere(id, series[index], startYear, endYear),
      ),
      origin: NSIDC_ORIGIN,
    },
    lastUpdated: seaIce.retrievedAt,
  };
}

@Injectable()
export class SeaIceService {
  constructor(
    private readonly nsidc: NsidcClient,
    private readonly providerStatus: NsidcStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(GLACIER_MELTING_CATEGORY);
  }

  /** The daily sea ice series of both hemispheres, resolved through its own snapshot. */
  getSeaIce(): Promise<Snapshotted<SeaIceResult>> {
    return this.snapshots.resolve(GLACIER_MELTING_SNAPSHOT_KEYS.seaIce, () => this.assemble());
  }

  private async assemble(): Promise<SeaIceResult> {
    const result = buildSeaIceData(await this.nsidc.getSeaIce());
    this.providerStatus.recordRetrieval(result.lastUpdated);

    return result;
  }
}
