import { Injectable } from '@nestjs/common';

import { MetricSeries, Pm25Data, listCountryEntityCodes } from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import { buildYearAlignedEntities, roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import {
  AIR_QUALITY_CATEGORY,
  AIR_QUALITY_CHART_TAB,
  MIN_WORLD_YEARS,
  PM25_CHART,
  PM25_DECIMALS,
  PM25_SNAPSHOT_KEY,
  PM25_START_YEAR,
  PM25_UNIT,
  SATPM_ORIGIN,
} from './air-quality.constants';

export interface BuildPm25Input {
  /** Raw provider concentrations, one series per entity. */
  pm25: MetricSeries[];
  /** Metadata of the indicator: names the dataset and carries the timestamp. */
  metadata: OwidIndicatorMetadata;
  /** Entity codes allowed in the response (places and World). */
  allowedCodes: ReadonlySet<string>;
}

export interface Pm25Result {
  data: Pm25Data;
  /** The provider's own timestamp. */
  lastUpdated: string;
}

const LABEL = 'PM2.5';

/**
 * Pure assembly of the endpoint payload. A blank stays `null`, never zero. Throws
 * `ProviderDataError` when the unit changed or the provider answered with nothing usable.
 */
export function buildPm25Data({ pm25, metadata, allowedCodes }: BuildPm25Input): Pm25Result {
  if (metadata.unit !== PM25_UNIT) {
    throw new ProviderDataError(
      `${LABEL} indicator ${metadata.id} has unit "${metadata.unit}", expected "${PM25_UNIT}"`,
    );
  }

  const { endYear, entities } = buildYearAlignedEntities({
    label: LABEL,
    startYear: PM25_START_YEAR,
    allowedCodes,
    measures: {
      pm25: { series: pm25, convert: (value: number) => roundTo(value, PM25_DECIMALS) },
    },
  });

  // The generic builder guarantees that World is present and first.
  const [world] = entities;
  if (world.pm25.filter((value) => value !== null).length < MIN_WORLD_YEARS) {
    throw new ProviderDataError(
      `${LABEL} response has fewer than ${MIN_WORLD_YEARS} years of values for World`,
    );
  }

  return {
    data: {
      startYear: PM25_START_YEAR,
      endYear,
      unit: PM25_UNIT,
      dataset: { name: metadata.datasetName, version: metadata.datasetVersion },
      origin: SATPM_ORIGIN,
      entities,
    },
    lastUpdated: metadata.updatedAt,
  };
}

@Injectable()
export class Pm25Service {
  private readonly allowedCodes = listCountryEntityCodes();
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(AIR_QUALITY_CATEGORY, [SATPM_ORIGIN]);
  }

  /**
   * Annual PM2.5 of every place plus World. A provider failure serves the stored last good
   * payload (`stale: true`) when there is one; without it the error becomes 502.
   */
  getPm25(): Promise<Snapshotted<Pm25Result>> {
    return this.snapshots.resolve(PM25_SNAPSHOT_KEY, () => this.assemble());
  }

  private async assemble(): Promise<Pm25Result> {
    const [pm25, metadata] = await Promise.all([
      this.owid.getGrapherSeries(PM25_CHART.slug, {
        column: PM25_CHART.column,
        tab: AIR_QUALITY_CHART_TAB,
        country: this.allowedCodes,
        timeRange: { from: PM25_START_YEAR, to: new Date().getUTCFullYear() },
      }),
      this.owid.getIndicatorMetadata(PM25_CHART.metadataIndicatorId),
    ]);

    const result = buildPm25Data({ pm25, metadata, allowedCodes: this.allowedCodeSet });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
