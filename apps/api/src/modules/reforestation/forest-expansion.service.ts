import { Injectable } from '@nestjs/common';

import {
  type ForestExpansionData,
  type ForestExpansionEntity,
  type MetricSeries,
  WORLD_ENTITY_CODE,
  iso2ForEntityCode,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import { FAO_FRA_ORIGIN } from '../../common/origins/fao';
import { latestTimestamp } from '../../common/series/build-year-aligned-entities';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { OwidClient } from '../providers/owid/owid-client.service';
import { OwidProviderStatus } from '../providers/owid/owid-provider-status';
import type { OwidIndicatorMetadata } from '../providers/owid/owid.types';

import {
  FOREST_EXPANSION_CHARTS,
  FOREST_EXPANSION_CHART_TAB,
  FOREST_EXPANSION_METADATA_UNIT,
  FOREST_EXPANSION_MIN_COUNTRIES,
  FOREST_EXPANSION_MIN_COUNTRIES_PER_PERIOD,
  FOREST_EXPANSION_PERIODS,
  FOREST_EXPANSION_PERIOD_LIST,
  FOREST_EXPANSION_UNIT,
  REFORESTATION_CATEGORY,
  REFORESTATION_SNAPSHOT_KEYS,
} from './reforestation.constants';

export interface BuildForestExpansionInput {
  /** Raw provider forest expansion (hectares per year), one series per entity. */
  expansion: MetricSeries[];
  /** Raw provider afforestation (hectares per year), one series per entity. */
  afforestation: MetricSeries[];
  /** Raw provider deforestation (hectares per year), one series per entity. */
  deforestation: MetricSeries[];
  /** Metadata of the three indicators: their units and the dataset's identity. */
  metadata: {
    expansion: OwidIndicatorMetadata;
    afforestation: OwidIndicatorMetadata;
    deforestation: OwidIndicatorMetadata;
  };
  /** Entity codes allowed in the response: countries only, no World and no aggregate. */
  allowedCodes: ReadonlySet<string>;
}

export interface ForestExpansionResult {
  data: ForestExpansionData;
  /** The provider's own timestamp: the latest `updatedAt` of the three indicators. */
  lastUpdated: string;
}

const LABEL = 'Forest expansion';

function assertUnit(metadata: OwidIndicatorMetadata): void {
  if (metadata.unit !== FOREST_EXPANSION_METADATA_UNIT) {
    throw new ProviderDataError(
      `${LABEL} indicator ${metadata.id} has unit "${metadata.unit}", expected "${FOREST_EXPANSION_METADATA_UNIT}"`,
    );
  }
}

/** One measure per entity code, one value per period (`null` for a blank, `0` kept). */
function valuesByPeriod(
  series: MetricSeries[],
  allowedCodes: ReadonlySet<string>,
  name: string,
): Map<string, { name: string; values: (number | null)[] }> {
  const result = new Map<string, { name: string; values: (number | null)[] }>();
  for (const { entityCode, entityName, points } of series) {
    for (const { year } of points) {
      if (!Object.hasOwn(FOREST_EXPANSION_PERIODS, year)) {
        throw new ProviderDataError(
          `${LABEL} ${name} of ${entityCode} has the year ${year}, which is not a known reporting period`,
        );
      }
    }
    if (!allowedCodes.has(entityCode)) {
      continue;
    }
    const values = FOREST_EXPANSION_PERIOD_LIST.map(({ startYear }) => {
      const value = points.find(({ year }) => year === startYear)?.value;
      return value === undefined || value === null ? null : Math.round(value);
    });
    result.set(entityCode, { name: entityName, values });
  }
  return result;
}

/**
 * Pure assembly of the endpoint payload: the reporting countries by name, one array per measure
 * over the five FRA 2025 periods. A blank stays `null` and a reported zero stays `0`. There is
 * no World or aggregate (the provider's World row only adds up the countries that reported).
 * Throws `ProviderDataError` when a unit changed, a year is not a known period, fewer than 100
 * countries are listed or a period has fewer than 50 countries with an expansion.
 */
export function buildForestExpansionData(input: BuildForestExpansionInput): ForestExpansionResult {
  const { metadata, allowedCodes } = input;
  assertUnit(metadata.expansion);
  assertUnit(metadata.afforestation);
  assertUnit(metadata.deforestation);

  const expansion = valuesByPeriod(input.expansion, allowedCodes, 'expansion');
  const afforestation = valuesByPeriod(input.afforestation, allowedCodes, 'afforestation');
  const deforestation = valuesByPeriod(input.deforestation, allowedCodes, 'deforestation');

  const emptyValues = FOREST_EXPANSION_PERIOD_LIST.map(() => null);
  const codes = new Set([...expansion.keys(), ...afforestation.keys(), ...deforestation.keys()]);
  const entities: ForestExpansionEntity[] = [];
  for (const code of codes) {
    const expansionValues = expansion.get(code)?.values ?? emptyValues;
    if (expansionValues.every((value) => value === null)) {
      continue;
    }
    entities.push({
      code,
      iso2: iso2ForEntityCode(code),
      name:
        (expansion.get(code) ?? afforestation.get(code) ?? deforestation.get(code))?.name ?? code,
      expansion: expansionValues,
      afforestation: afforestation.get(code)?.values ?? emptyValues,
      deforestation: deforestation.get(code)?.values ?? emptyValues,
    });
  }
  entities.sort((a, b) => a.name.localeCompare(b.name, 'en'));

  if (entities.length < FOREST_EXPANSION_MIN_COUNTRIES) {
    throw new ProviderDataError(
      `${LABEL} response has ${entities.length} countries, expected at least ${FOREST_EXPANSION_MIN_COUNTRIES}`,
    );
  }
  FOREST_EXPANSION_PERIOD_LIST.forEach(({ id }, index) => {
    const count = entities.filter(({ expansion: values }) => values[index] !== null).length;
    if (count < FOREST_EXPANSION_MIN_COUNTRIES_PER_PERIOD) {
      throw new ProviderDataError(
        `${LABEL} period ${id} has ${count} countries, expected at least ${FOREST_EXPANSION_MIN_COUNTRIES_PER_PERIOD}`,
      );
    }
  });

  return {
    data: {
      unit: FOREST_EXPANSION_UNIT,
      periods: [...FOREST_EXPANSION_PERIOD_LIST],
      dataset: {
        name: metadata.expansion.datasetName,
        version: metadata.expansion.datasetVersion,
      },
      origin: FAO_FRA_ORIGIN,
      entities,
    },
    lastUpdated: latestTimestamp(
      metadata.expansion.updatedAt,
      metadata.afforestation.updatedAt,
      metadata.deforestation.updatedAt,
    ),
  };
}

@Injectable()
export class ForestExpansionService {
  /** Countries only: the World and the OWID regions are never requested. */
  private readonly allowedCodes = listCountryEntityCodes().filter(
    (code) => code !== WORLD_ENTITY_CODE,
  );
  private readonly allowedCodeSet: ReadonlySet<string> = new Set(this.allowedCodes);

  constructor(
    private readonly owid: OwidClient,
    private readonly providerStatus: OwidProviderStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(REFORESTATION_CATEGORY, [FAO_FRA_ORIGIN]);
  }

  /**
   * Forest expansion, afforestation and deforestation per country and period. A provider failure
   * serves the stored last good payload (`stale: true`); without one the error becomes 502.
   */
  getForestExpansion(): Promise<Snapshotted<ForestExpansionResult>> {
    return this.snapshots.resolve(REFORESTATION_SNAPSHOT_KEYS.forestExpansion, () =>
      this.assemble(),
    );
  }

  private async assemble(): Promise<ForestExpansionResult> {
    const { expansion, afforestation, deforestation } = FOREST_EXPANSION_CHARTS;
    const options = { tab: FOREST_EXPANSION_CHART_TAB, country: this.allowedCodes } as const;
    const [
      expansionSeries,
      afforestationSeries,
      deforestationSeries,
      expansionMeta,
      afforestationMeta,
      deforestationMeta,
    ] = await Promise.all([
      this.owid.getGrapherSeries(expansion.slug, { ...options, column: expansion.column }),
      this.owid.getGrapherSeries(afforestation.slug, { ...options, column: afforestation.column }),
      this.owid.getGrapherSeries(deforestation.slug, { ...options, column: deforestation.column }),
      this.owid.getIndicatorMetadata(expansion.metadataIndicatorId),
      this.owid.getIndicatorMetadata(afforestation.metadataIndicatorId),
      this.owid.getIndicatorMetadata(deforestation.metadataIndicatorId),
    ]);

    const result = buildForestExpansionData({
      expansion: expansionSeries,
      afforestation: afforestationSeries,
      deforestation: deforestationSeries,
      metadata: {
        expansion: expansionMeta,
        afforestation: afforestationMeta,
        deforestation: deforestationMeta,
      },
      allowedCodes: this.allowedCodeSet,
    });
    this.providerStatus.recordProviderUpdate(result.lastUpdated);

    return result;
  }
}
