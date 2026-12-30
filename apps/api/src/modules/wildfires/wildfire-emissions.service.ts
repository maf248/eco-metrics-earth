import { Injectable } from '@nestjs/common';

import {
  type MetricSeries,
  type WildfireEmissionsData,
  WORLD_ENTITY_CODE,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { buildYearAlignedEntities, roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import { lastCompleteYear, upToYear } from './last-complete-year';
import { requireIndicatorId, requireUnit, requireWorldYears } from './provider-checks';
import {
  EMISSIONS_CHART,
  EMISSIONS_SNAPSHOT_KEY,
  EMISSIONS_START_YEAR,
  GWIS_TRENDS_ORIGIN,
  TONNES_UNIT,
  WHOLE_DECIMALS,
  WILDFIRES_CATEGORY,
  WILDFIRES_CHART_TAB,
} from './wildfires.constants';

export interface BuildWildfireEmissionsInput {
  /** Raw provider CO2 emissions (tonnes), one series per entity. */
  co2: MetricSeries[];
  metadata: OwidIndicatorMetadata;
  /** Entity codes allowed in the response (countries, Kosovo and World). */
  allowedCodes: ReadonlySet<string>;
}

export interface WildfireEmissionsResult {
  data: WildfireEmissionsData;
  /** The provider's own timestamp (`updatedAt` of the indicator). */
  lastUpdated: string;
}

const LABEL = 'Wildfire emissions';

/** Pure assembly of the endpoint payload: whole tonnes, without the year in progress. */
export function buildWildfireEmissionsData({
  co2,
  metadata,
  allowedCodes,
}: BuildWildfireEmissionsInput): WildfireEmissionsResult {
  requireUnit(LABEL, metadata, TONNES_UNIT);

  const { endYear, entities } = buildYearAlignedEntities({
    label: LABEL,
    startYear: EMISSIONS_START_YEAR,
    allowedCodes,
    measures: {
      co2: {
        series: upToYear(co2, lastCompleteYear(LABEL, co2, metadata.updatedAt)),
        convert: (value: number) => roundTo(value, WHOLE_DECIMALS),
      },
    },
  });
  requireWorldYears(LABEL, entities.find(({ code }) => code === WORLD_ENTITY_CODE)?.co2);

  return {
    data: {
      startYear: EMISSIONS_START_YEAR,
      endYear,
      unit: TONNES_UNIT,
      dataset: { name: metadata.datasetName, version: metadata.datasetVersion },
      origin: GWIS_TRENDS_ORIGIN,
      entities,
    },
    lastUpdated: metadata.updatedAt,
  };
}

@Injectable()
export class WildfireEmissionsService {
  private readonly allowedCodes = listCountryEntityCodes();
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(WILDFIRES_CATEGORY, [GWIS_TRENDS_ORIGIN]);
  }

  /** CO2 released by fires per complete year since 2003, of every country plus World. */
  getEmissions(): Promise<Snapshotted<WildfireEmissionsResult>> {
    return this.snapshots.resolve(EMISSIONS_SNAPSHOT_KEY, () => this.assemble());
  }

  private async assemble(): Promise<WildfireEmissionsResult> {
    const { slug, column } = EMISSIONS_CHART;
    const [co2, metadata] = await Promise.all([
      this.owid.getGrapherSeries(slug, {
        column,
        tab: WILDFIRES_CHART_TAB,
        country: this.allowedCodes,
        timeRange: { from: EMISSIONS_START_YEAR, to: new Date().getUTCFullYear() },
      }),
      this.owid
        .getGrapherIndicatorIds(slug)
        .then((ids) => this.owid.getIndicatorMetadata(requireIndicatorId(LABEL, ids, column))),
    ]);
    const result = buildWildfireEmissionsData({
      co2,
      metadata,
      allowedCodes: this.allowedCodeSet,
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
