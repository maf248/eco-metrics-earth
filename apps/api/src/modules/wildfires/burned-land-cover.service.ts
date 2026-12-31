import { Injectable } from '@nestjs/common';

import {
  BURNED_LAND_COVER_IDS,
  type BurnedLandCoverData,
  type BurnedLandCoverId,
  type MetricSeries,
  WORLD_ENTITY_CODE,
} from '@eco-metrics/shared';

import { alignSeriesToYears, roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import { lastCompleteYear } from './last-complete-year';
import { requireIndicatorId, requireUnit, requireWorldYears } from './provider-checks';
import {
  GWIS_LAND_COVER_ORIGIN,
  HECTARES_UNIT,
  LAND_COVER_CHART,
  LAND_COVER_SNAPSHOT_KEY,
  LAND_COVER_START_YEAR,
  WHOLE_DECIMALS,
  WILDFIRES_CATEGORY,
  WILDFIRES_CHART_TAB,
} from './wildfires.constants';

export interface BuildBurnedLandCoverInput {
  /** Raw provider burned area (hectares) by type of land: one series per entity. */
  covers: Record<BurnedLandCoverId, MetricSeries[]>;
  metadata: OwidIndicatorMetadata;
}

export interface BurnedLandCoverResult {
  data: BurnedLandCoverData;
  /** The provider's own timestamp (`updatedAt` of the indicator). */
  lastUpdated: string;
}

const LABEL = 'Burned land cover';

const isWorld = ({ entityCode }: MetricSeries): boolean => entityCode === WORLD_ENTITY_CODE;

/**
 * Pure assembly of the endpoint payload, for World only: by country the source's land classes
 * mislead (most of what burns in Canada is classed as savanna). Whole hectares, blanks `null`, without the year in progress.
 */
export function buildBurnedLandCoverData({
  covers,
  metadata,
}: BuildBurnedLandCoverInput): BurnedLandCoverResult {
  requireUnit(LABEL, metadata, HECTARES_UNIT);

  const worldSeries = BURNED_LAND_COVER_IDS.map((id) => covers[id].find(isWorld));
  const points = worldSeries.flatMap((series) => series?.points ?? []);
  const endYear = lastCompleteYear(
    LABEL,
    [{ entityCode: WORLD_ENTITY_CODE, entityName: 'World', points }],
    metadata.updatedAt,
  );

  const length = endYear - LAND_COVER_START_YEAR + 1;
  const world = Object.fromEntries(
    BURNED_LAND_COVER_IDS.map((id, index) => [
      id,
      alignSeriesToYears(worldSeries[index], LAND_COVER_START_YEAR, length, (value) =>
        roundTo(value, WHOLE_DECIMALS),
      ),
    ]),
  ) as BurnedLandCoverData['world'];
  for (const id of BURNED_LAND_COVER_IDS) {
    requireWorldYears(`${LABEL} (${id})`, world[id]);
  }

  return {
    data: {
      startYear: LAND_COVER_START_YEAR,
      endYear,
      unit: HECTARES_UNIT,
      dataset: { name: metadata.datasetName, version: metadata.datasetVersion },
      origin: GWIS_LAND_COVER_ORIGIN,
      world,
    },
    lastUpdated: metadata.updatedAt,
  };
}

@Injectable()
export class BurnedLandCoverService {
  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(WILDFIRES_CATEGORY, [GWIS_LAND_COVER_ORIGIN]);
  }

  /** Hectares burned in the world per year since 2002 by type of land. */
  getLandCover(): Promise<Snapshotted<BurnedLandCoverResult>> {
    return this.snapshots.resolve(LAND_COVER_SNAPSHOT_KEY, () => this.assemble());
  }

  /** The five columns share one cached download. */
  private async assemble(): Promise<BurnedLandCoverResult> {
    const { slug, columns } = LAND_COVER_CHART;
    const [series, metadata] = await Promise.all([
      Promise.all(
        BURNED_LAND_COVER_IDS.map((id) =>
          this.owid.getGrapherSeries(slug, {
            column: columns[id],
            tab: WILDFIRES_CHART_TAB,
            country: [WORLD_ENTITY_CODE],
            timeRange: { from: LAND_COVER_START_YEAR, to: new Date().getUTCFullYear() },
          }),
        ),
      ),
      this.owid
        .getGrapherIndicatorIds(slug)
        .then((ids) =>
          this.owid.getIndicatorMetadata(requireIndicatorId(LABEL, ids, columns.forests)),
        ),
    ]);
    const result = buildBurnedLandCoverData({
      covers: Object.fromEntries(
        BURNED_LAND_COVER_IDS.map((id, index) => [id, series[index]]),
      ) as Record<BurnedLandCoverId, MetricSeries[]>,
      metadata,
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
