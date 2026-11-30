import { Injectable } from '@nestjs/common';

import {
  AIR_POLLUTANT_IDS,
  AirEmissionsData,
  AirPollutantId,
  EU27_ENTITY_CODE,
  MetricSeries,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import {
  type MeasureInput,
  buildYearAlignedEntities,
} from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import {
  AIR_EMISSIONS_CHART,
  AIR_EMISSIONS_METADATA_UNIT,
  AIR_EMISSIONS_SIGNIFICANT_DIGITS,
  AIR_EMISSIONS_SNAPSHOT_KEY,
  AIR_EMISSIONS_START_YEAR,
  AIR_EMISSIONS_UNIT,
  AIR_POLLUTANTS,
  AIR_POLLUTANT_COLUMNS,
  AIR_QUALITY_CATEGORY,
  AIR_QUALITY_CHART_TAB,
  CEDS_ORIGIN,
  MIN_WORLD_YEARS,
  TONNES_PER_UNIT,
} from './air-quality.constants';

export interface BuildAirEmissionsInput {
  /** Raw provider series by pollutant: one series per entity, tonnes. */
  pollutants: Record<AirPollutantId, MetricSeries[]>;
  /** Metadata of the indicator that names the dataset and carries the timestamp. */
  metadata: OwidIndicatorMetadata;
  /** Entity codes allowed in the response (countries, World and the EU27). */
  allowedCodes: ReadonlySet<string>;
}

export interface AirEmissionsResult {
  data: AirEmissionsData;
  /** The provider's own timestamp. */
  lastUpdated: string;
}

const LABEL = 'Air pollutant emissions';

/** Tonnes to thousand tonnes, at the precision of the source's inventories. */
function toServedUnit(tonnes: number): number {
  return Number((tonnes / TONNES_PER_UNIT).toPrecision(AIR_EMISSIONS_SIGNIFICANT_DIGITS));
}

/**
 * Pure assembly of the endpoint payload: one year-aligned array per pollutant. A blank stays
 * `null`, never zero. Throws `ProviderDataError` when the unit changed or the provider answered
 * with nothing usable.
 */
export function buildAirEmissionsData(input: BuildAirEmissionsInput): AirEmissionsResult {
  const { metadata, allowedCodes } = input;
  if (metadata.unit !== AIR_EMISSIONS_METADATA_UNIT) {
    throw new ProviderDataError(
      `${LABEL} indicator ${metadata.id} has unit "${metadata.unit}", expected "${AIR_EMISSIONS_METADATA_UNIT}"`,
    );
  }

  const { endYear, entities } = buildYearAlignedEntities({
    label: LABEL,
    startYear: AIR_EMISSIONS_START_YEAR,
    allowedCodes,
    measures: Object.fromEntries(
      AIR_POLLUTANT_IDS.map((id) => [
        id,
        { series: input.pollutants[id], convert: toServedUnit } satisfies MeasureInput,
      ]),
    ) as Record<AirPollutantId, MeasureInput>,
  });

  // The generic builder guarantees that World is present and first.
  const [world] = entities;
  for (const id of AIR_POLLUTANT_IDS) {
    if (world[id].filter((value) => value !== null).length < MIN_WORLD_YEARS) {
      throw new ProviderDataError(
        `${LABEL} response has fewer than ${MIN_WORLD_YEARS} years of ${id} for World`,
      );
    }
  }

  return {
    data: {
      startYear: AIR_EMISSIONS_START_YEAR,
      endYear,
      unit: AIR_EMISSIONS_UNIT,
      dataset: { name: metadata.datasetName, version: metadata.datasetVersion },
      origin: CEDS_ORIGIN,
      pollutants: AIR_POLLUTANTS.map(({ id, name }) => ({ id, name })),
      entities,
    },
    lastUpdated: metadata.updatedAt,
  };
}

@Injectable()
export class AirEmissionsService {
  private readonly allowedCodes = [...listCountryEntityCodes(), EU27_ENTITY_CODE];
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(AIR_QUALITY_CATEGORY, [CEDS_ORIGIN]);
  }

  /**
   * Annual emissions of four pollutants of every country, World and the EU27. A provider failure
   * serves the stored last good payload (`stale: true`) when there is one; without it the error
   * becomes 502.
   */
  getEmissions(): Promise<Snapshotted<AirEmissionsResult>> {
    return this.snapshots.resolve(AIR_EMISSIONS_SNAPSHOT_KEY, () => this.assemble());
  }

  /** The four columns share one cached download, so a cold start costs two requests. */
  private async assemble(): Promise<AirEmissionsResult> {
    const options = {
      tab: AIR_QUALITY_CHART_TAB,
      country: this.allowedCodes,
      timeRange: { from: AIR_EMISSIONS_START_YEAR, to: new Date().getUTCFullYear() },
    } as const;

    const [series, metadata] = await Promise.all([
      Promise.all(
        AIR_POLLUTANT_IDS.map((id) =>
          this.owid.getGrapherSeries(AIR_EMISSIONS_CHART.slug, {
            ...options,
            column: AIR_POLLUTANT_COLUMNS[id],
          }),
        ),
      ),
      this.owid.getIndicatorMetadata(AIR_EMISSIONS_CHART.metadataIndicatorId),
    ]);

    const result = buildAirEmissionsData({
      pollutants: Object.fromEntries(
        AIR_POLLUTANT_IDS.map((id, index) => [id, series[index]]),
      ) as Record<AirPollutantId, MetricSeries[]>,
      metadata,
      allowedCodes: this.allowedCodeSet,
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
