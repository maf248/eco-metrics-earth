import { Injectable } from '@nestjs/common';

import type { LivingPlanetIndexData, LivingPlanetIndexRegion } from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import { roundTo } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata, OwidNamedSeries } from '../providers/owid/owid.types';

import {
  ENDANGERED_SPECIES_CATEGORY,
  ENDANGERED_SPECIES_SNAPSHOT_KEYS,
  LIVING_PLANET_INDEX_BASE_YEAR,
  LIVING_PLANET_INDEX_CHART,
  LIVING_PLANET_INDEX_DECIMALS,
  LIVING_PLANET_INDEX_ORIGIN,
  LIVING_PLANET_INDEX_REGIONS,
  LIVING_PLANET_INDEX_UNIT,
} from './endangered-species.constants';

export interface BuildLivingPlanetIndexInput {
  /** The raw provider series by entity name; entities that are not served are ignored. */
  series: OwidNamedSeries[];
  /** Metadata of the central estimate's indicator: it carries the provider's timestamp. */
  metadata: OwidIndicatorMetadata;
}

export interface LivingPlanetIndexResult {
  data: LivingPlanetIndexData;
  /** The provider's own timestamp (`updatedAt` of the indicator metadata). */
  lastUpdated: string;
}

const COLUMNS = LIVING_PLANET_INDEX_CHART.columns;
const LABEL = 'Living Planet Index';

/**
 * Pure assembly of the payload: the six regions, World first, aligned to one year range with
 * `null` for a year without a value, rounded to four decimals. Throws `ProviderDataError` when a
 * region or one of its columns is missing, or when the World is not 1 in the base year.
 */
export function buildLivingPlanetIndexData(
  input: BuildLivingPlanetIndexInput,
): LivingPlanetIndexResult {
  const served = LIVING_PLANET_INDEX_REGIONS.map(({ code, name }) => {
    const series = input.series.find(({ entityName }) => entityName === name);
    if (!series || series.years.length === 0) {
      throw new ProviderDataError(`${LABEL} response has no values for "${name}"`);
    }
    for (const column of Object.values(COLUMNS)) {
      if (!Array.isArray(series.values[column])) {
        throw new ProviderDataError(`${LABEL} response has no "${column}" column for "${name}"`);
      }
    }
    return { code, name, series };
  });

  const startYear = Math.min(...served.map(({ series }) => series.years[0]));
  const endYear = Math.max(...served.map(({ series }) => series.years[series.years.length - 1]));
  const length = endYear - startYear + 1;

  const align = (series: OwidNamedSeries, column: string): (number | null)[] => {
    const aligned = new Array<number | null>(length).fill(null);
    series.years.forEach((year, index) => {
      const value = series.values[column][index];
      aligned[year - startYear] =
        value === null ? null : roundTo(value, LIVING_PLANET_INDEX_DECIMALS);
    });
    return aligned;
  };

  const regions: LivingPlanetIndexRegion[] = served.map(({ code, name, series }) => ({
    code,
    name,
    central: align(series, COLUMNS.central),
    lower: align(series, COLUMNS.lower),
    upper: align(series, COLUMNS.upper),
  }));

  const baseValue = regions[0].central[LIVING_PLANET_INDEX_BASE_YEAR - startYear];
  if (baseValue !== 1) {
    throw new ProviderDataError(
      `${LABEL} World value in ${LIVING_PLANET_INDEX_BASE_YEAR} is ${String(baseValue)}, expected 1`,
    );
  }

  return {
    data: {
      startYear,
      endYear,
      baseYear: LIVING_PLANET_INDEX_BASE_YEAR,
      unit: LIVING_PLANET_INDEX_UNIT,
      regions,
      origin: LIVING_PLANET_INDEX_ORIGIN,
    },
    lastUpdated: input.metadata.updatedAt,
  };
}

@Injectable()
export class LivingPlanetIndexService {
  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(ENDANGERED_SPECIES_CATEGORY, [LIVING_PLANET_INDEX_ORIGIN]);
  }

  /**
   * The Living Planet Index of the World and five regions, resolved through its own snapshot.
   * `recordProviderUpdate` runs inside the assembly, so only for fresh results.
   */
  getLivingPlanetIndex(): Promise<Snapshotted<LivingPlanetIndexResult>> {
    return this.snapshots.resolve(ENDANGERED_SPECIES_SNAPSHOT_KEYS.livingPlanetIndex, () =>
      this.assemble(),
    );
  }

  private async assemble(): Promise<LivingPlanetIndexResult> {
    const [series, metadata] = await Promise.all([
      this.owid.getGrapherNamedSeries(LIVING_PLANET_INDEX_CHART.slug, {
        tab: LIVING_PLANET_INDEX_CHART.tab,
        entities: LIVING_PLANET_INDEX_REGIONS.map(({ name }) => name),
        columns: Object.values(COLUMNS),
      }),
      this.owid.getIndicatorMetadata(LIVING_PLANET_INDEX_CHART.metadataIndicatorId),
    ]);

    const result = buildLivingPlanetIndexData({ series, metadata });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
