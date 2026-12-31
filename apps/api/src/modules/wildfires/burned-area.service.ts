import { Injectable } from '@nestjs/common';

import {
  type BurnedAreaData,
  type MetricSeries,
  WORLD_ENTITY_CODE,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import {
  buildYearAlignedEntities,
  latestTimestamp,
  roundTo,
} from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { FAOSTAT_ORIGIN } from '../providers/faostat/faostat.constants';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import { lastCompleteYear, upToYear } from './last-complete-year';
import { requireIndicatorId, requireUnit, requireWorldYears } from './provider-checks';
import {
  BURNED_AREA_CHART,
  BURNED_AREA_SNAPSHOT_KEY,
  BURNED_AREA_START_YEAR,
  BURNED_AREA_UNITS,
  BURNED_SHARE_CHART,
  GWIS_TRENDS_ORIGIN,
  HECTARES_UNIT,
  SHARE_DECIMALS,
  SHARE_METADATA_UNIT,
  WHOLE_DECIMALS,
  WILDFIRES_CATEGORY,
  WILDFIRES_CHART_TAB,
} from './wildfires.constants';

export interface BuildBurnedAreaInput {
  /** Raw provider burned area (hectares), one series per entity. */
  area: MetricSeries[];
  /** Raw provider burned area as a share of land area (%), one series per entity. */
  share: MetricSeries[];
  areaMetadata: OwidIndicatorMetadata;
  shareMetadata: OwidIndicatorMetadata;
  /** Entity codes allowed in the response (countries, Kosovo and World). */
  allowedCodes: ReadonlySet<string>;
}

export interface BurnedAreaResult {
  data: BurnedAreaData;
  /** The provider's own timestamp: the latest `updatedAt` of the two indicators. */
  lastUpdated: string;
}

const LABEL = 'Burned area';

/**
 * Pure assembly of the endpoint payload: checks both units, drops the year in progress (the
 * earlier of the two series' last complete years wins, so both measures end together) and aligns
 * the measures by year. A blank stays `null`, never zero.
 */
export function buildBurnedAreaData(input: BuildBurnedAreaInput): BurnedAreaResult {
  const { area, share, areaMetadata, shareMetadata, allowedCodes } = input;
  requireUnit(LABEL, areaMetadata, HECTARES_UNIT);
  requireUnit(LABEL, shareMetadata, SHARE_METADATA_UNIT);

  const lastYear = Math.min(
    lastCompleteYear(LABEL, area, areaMetadata.updatedAt),
    lastCompleteYear(LABEL, share, shareMetadata.updatedAt),
  );
  const { endYear, entities } = buildYearAlignedEntities({
    label: LABEL,
    startYear: BURNED_AREA_START_YEAR,
    allowedCodes,
    measures: {
      area: {
        series: upToYear(area, lastYear),
        convert: (value: number) => roundTo(value, WHOLE_DECIMALS),
      },
      share: {
        series: upToYear(share, lastYear),
        convert: (value: number) => roundTo(value, SHARE_DECIMALS),
      },
    },
  });
  const world = entities.find(({ code }) => code === WORLD_ENTITY_CODE);
  requireWorldYears(LABEL, world?.area);
  requireWorldYears(LABEL, world?.share);

  return {
    data: {
      startYear: BURNED_AREA_START_YEAR,
      endYear,
      units: { ...BURNED_AREA_UNITS },
      dataset: { name: areaMetadata.datasetName, version: areaMetadata.datasetVersion },
      origin: GWIS_TRENDS_ORIGIN,
      landAreaOrigin: FAOSTAT_ORIGIN,
      entities,
    },
    lastUpdated: latestTimestamp(areaMetadata.updatedAt, shareMetadata.updatedAt),
  };
}

@Injectable()
export class BurnedAreaService {
  private readonly allowedCodes = listCountryEntityCodes();
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(WILDFIRES_CATEGORY, [GWIS_TRENDS_ORIGIN, FAOSTAT_ORIGIN]);
  }

  /**
   * Area burned per complete year since 2012, in hectares and as a share of land, of every
   * country plus World. A provider failure serves the stored last good payload (`stale: true`)
   * when there is one; without it the error propagates and becomes 502 in the global filter.
   */
  getBurnedArea(): Promise<Snapshotted<BurnedAreaResult>> {
    return this.snapshots.resolve(BURNED_AREA_SNAPSHOT_KEY, () => this.assemble());
  }

  private async assemble(): Promise<BurnedAreaResult> {
    const [area, share] = await Promise.all([
      this.readChart(BURNED_AREA_CHART),
      this.readChart(BURNED_SHARE_CHART),
    ]);
    const result = buildBurnedAreaData({
      area: area.series,
      share: share.series,
      areaMetadata: area.metadata,
      shareMetadata: share.metadata,
      allowedCodes: this.allowedCodeSet,
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }

  private async readChart({
    slug,
    column,
  }: {
    slug: string;
    column: string;
  }): Promise<{ series: MetricSeries[]; metadata: OwidIndicatorMetadata }> {
    const [series, metadata] = await Promise.all([
      this.owid.getGrapherSeries(slug, {
        column,
        tab: WILDFIRES_CHART_TAB,
        country: this.allowedCodes,
        timeRange: { from: BURNED_AREA_START_YEAR, to: new Date().getUTCFullYear() },
      }),
      this.owid
        .getGrapherIndicatorIds(slug)
        .then((ids) => this.owid.getIndicatorMetadata(requireIndicatorId(LABEL, ids, column))),
    ]);
    return { series, metadata };
  }
}
