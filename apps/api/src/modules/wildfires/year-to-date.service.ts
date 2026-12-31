import { Injectable } from '@nestjs/common';

import {
  type BurnedAreaToDateData,
  type BurnedAreaToDateEntity,
  type MetricSeries,
  WILDFIRE_WEEKS,
  WORLD_ENTITY_CODE,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import { buildYearAlignedEntities, roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import { upToYear } from './last-complete-year';
import { requireUnit } from './provider-checks';
import {
  GWIS_TRENDS_ORIGIN,
  HECTARES_UNIT,
  MIN_WORLD_YEARS,
  WHOLE_DECIMALS,
  WILDFIRES_CATEGORY,
  WILDFIRES_CHART_TAB,
  YEAR_TO_DATE_CHART,
  YEAR_TO_DATE_SNAPSHOT_KEY,
} from './wildfires.constants';

type Weeks = (number | null)[];

/** Measure key of a year: a letter keeps it apart from the entity's own fields. */
type YearKey = `y${number}`;
const yearKey = (year: number): YearKey => `y${year}`;

export interface BuildYearToDateInput {
  /** Raw cumulative series by year: one per entity, whose point `year` is the week (1 to 52). */
  byYear: ReadonlyMap<number, MetricSeries[]>;
  /** Metadata of the latest year's indicator. */
  metadata: OwidIndicatorMetadata;
  /** Entity codes allowed in the response (countries, Kosovo and World). */
  allowedCodes: ReadonlySet<string>;
}

export interface YearToDateResult {
  data: BurnedAreaToDateData;
  /** The provider's own timestamp (`updatedAt` of the latest year's indicator). */
  lastUpdated: string;
}

const LABEL = 'Burned area to date';

/** The chart's yearly columns by year, ascending. */
export function yearColumns(columns: readonly string[]): Map<number, string> {
  const entries = columns.flatMap((column): [number, string][] => {
    const year = YEAR_TO_DATE_CHART.columnPattern.exec(column)?.[1];
    return year === undefined ? [] : [[Number(year), column]];
  });
  return new Map(entries.sort(([a], [b]) => a - b));
}

/** The lowest or highest value of several weekly series at each week, ignoring blanks. */
function weeklyExtreme(series: readonly Weeks[], pick: (...values: number[]) => number): Weeks {
  return Array.from({ length: WILDFIRE_WEEKS }, (_, week) => {
    const values = series.flatMap((weeks) => weeks[week] ?? []);
    return values.length === 0 ? null : pick(...values);
  });
}

/**
 * Pure assembly of the endpoint payload. The latest year is the last one with a World value (a
 * new year's column can exist before it has any); every earlier year feeds the weekly range, so
 * the payload carries four curves per entity instead of one per year.
 */
export function buildYearToDateData({
  byYear,
  metadata,
  allowedCodes,
}: BuildYearToDateInput): YearToDateResult {
  requireUnit(LABEL, metadata, HECTARES_UNIT);

  const { entities } = buildYearAlignedEntities<YearKey>({
    label: LABEL,
    startYear: 1,
    allowedCodes,
    measures: Object.fromEntries(
      [...byYear].map(([year, series]) => [
        yearKey(year),
        // A 53rd week would not fit the 52 of the payload.
        {
          series: upToYear(series, WILDFIRE_WEEKS),
          convert: (value: number) => roundTo(value, WHOLE_DECIMALS),
        },
      ]),
    ),
  });
  const world = entities.find(({ code }) => code === WORLD_ENTITY_CODE);
  // Week number of the last World value, 0 when the year has none yet.
  const lastWeekOf = (year: number): number =>
    (world?.[yearKey(year)] ?? []).reduce<number>(
      (last, value, index) => (value === null ? last : index + 1),
      0,
    );
  const years = [...byYear.keys()].filter((year) => lastWeekOf(year) > 0).sort((a, b) => a - b);
  if (years.length < MIN_WORLD_YEARS) {
    throw new ProviderDataError(
      `${LABEL} response has fewer than ${MIN_WORLD_YEARS} years of values for World`,
    );
  }

  const year = years[years.length - 1];
  const earlier = years.slice(0, -1);
  const previousYear = earlier[earlier.length - 1];
  // The builder ends the arrays at the last week with a value: every curve covers the whole year.
  const wholeYear = (weeks: Weeks): Weeks =>
    Array.from({ length: WILDFIRE_WEEKS }, (_, week) => weeks[week] ?? null);

  return {
    data: {
      year,
      previousYear,
      firstYear: earlier[0],
      lastWeek: lastWeekOf(year),
      unit: HECTARES_UNIT,
      dataset: { name: metadata.datasetName, version: metadata.datasetVersion },
      origin: GWIS_TRENDS_ORIGIN,
      entities: entities.map((entity): BurnedAreaToDateEntity => {
        const pastYears = earlier.map((past) => entity[yearKey(past)]);
        return {
          code: entity.code,
          iso2: entity.iso2,
          name: entity.name,
          current: wholeYear(entity[yearKey(year)]),
          previous: wholeYear(entity[yearKey(previousYear)]),
          low: weeklyExtreme(pastYears, Math.min),
          high: weeklyExtreme(pastYears, Math.max),
        };
      }),
    },
    lastUpdated: metadata.updatedAt,
  };
}

@Injectable()
export class YearToDateService {
  private readonly allowedCodes = listCountryEntityCodes();
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(WILDFIRES_CATEGORY, [GWIS_TRENDS_ORIGIN]);
  }

  /** Cumulative area burned week by week: the latest year, the one before and the range. */
  getYearToDate(): Promise<Snapshotted<YearToDateResult>> {
    return this.snapshots.resolve(YEAR_TO_DATE_SNAPSHOT_KEY, () => this.assemble());
  }

  /** The chart gains a column every year: its own metadata says which ones it has today. */
  private async assemble(): Promise<YearToDateResult> {
    const { slug } = YEAR_TO_DATE_CHART;
    const ids = await this.owid.getGrapherIndicatorIds(slug);
    const columns = [...yearColumns(Object.keys(ids))];
    if (columns.length === 0) {
      throw new ProviderDataError(`${LABEL} chart has no yearly columns`);
    }

    // The columns share one cached download.
    const [series, metadata] = await Promise.all([
      Promise.all(
        columns.map(([, column]) =>
          this.owid.getGrapherSeries(slug, {
            column,
            tab: WILDFIRES_CHART_TAB,
            country: this.allowedCodes,
          }),
        ),
      ),
      this.owid.getIndicatorMetadata(ids[columns[columns.length - 1][1]]),
    ]);
    const result = buildYearToDateData({
      byYear: new Map(columns.map(([year], index) => [year, series[index]])),
      metadata,
      allowedCodes: this.allowedCodeSet,
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
