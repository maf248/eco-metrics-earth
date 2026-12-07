import { Injectable } from '@nestjs/common';

import {
  type ForestCompositionData,
  type ForestCompositionEntity,
  WORLD_ENTITY_CODE,
  iso2ForEntityCode,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../common/errors/provider-error';
import {
  ProviderSnapshotService,
  type Snapshotted,
} from '../../common/snapshots/provider-snapshot.service';
import { FaostatClient, type FaostatFile } from '../providers/faostat/faostat-client.service';
import { FaostatStatus } from '../providers/faostat/faostat-status';
import {
  FAOSTAT_ENTITY_NAMES,
  FAOSTAT_HECTARES_PER_UNIT,
  FAOSTAT_ORIGIN,
} from '../providers/faostat/faostat.constants';
import type { FaostatEntityRows } from '../providers/faostat/faostat.parser';

import {
  FOREST_COMPOSITION_DATASET_NAME,
  FOREST_COMPOSITION_START_YEAR,
  FOREST_COMPOSITION_UNIT,
  REFORESTATION_CATEGORY,
  REFORESTATION_SNAPSHOT_KEYS,
} from './reforestation.constants';

export interface ForestCompositionResult {
  data: ForestCompositionData;
  /** The zip's `Last-Modified` time, or the time of the download when the server sent none. */
  lastUpdated: string;
}

/** Thousand hectares as whole hectares. */
function toHectares(thousandHectares: number): number {
  return Math.round(thousandHectares * FAOSTAT_HECTARES_PER_UNIT);
}

/** The value of a year of a record object, `undefined` when the source has none. */
function valueOf(values: Record<number, number>, year: number): number | undefined {
  return Object.hasOwn(values, year) ? values[year] : undefined;
}

/** The latest year in which any entity has both values. */
function latestYear(entities: readonly FaostatEntityRows[]): number | undefined {
  let latest: number | undefined;
  for (const { planted, natural } of entities) {
    for (const key of Object.keys(planted)) {
      const year = Number(key);
      if (
        year >= FOREST_COMPOSITION_START_YEAR &&
        Object.hasOwn(natural, year) &&
        (latest === undefined || year > latest)
      ) {
        latest = year;
      }
    }
  }
  return latest;
}

/**
 * Pure assembly of the endpoint payload from the parsed FAOSTAT rows: World first, then the
 * countries by name, year-aligned arrays in whole hectares from 1990. A year has both values or
 * neither, so a stack never shows one layer. An entity with no year at all is left out. Names are
 * the site's, never FAO's.
 */
export function buildForestCompositionData(file: FaostatFile): ForestCompositionResult {
  const endYear = latestYear(file.rows.entities);
  if (endYear === undefined) {
    throw new ProviderDataError('Forest composition response has no year with both values');
  }
  const years = Array.from(
    { length: endYear - FOREST_COMPOSITION_START_YEAR + 1 },
    (_, index) => FOREST_COMPOSITION_START_YEAR + index,
  );

  const entities: ForestCompositionEntity[] = [];
  for (const row of file.rows.entities) {
    const planted: (number | null)[] = [];
    const natural: (number | null)[] = [];
    for (const year of years) {
      const p = valueOf(row.planted, year);
      const n = valueOf(row.natural, year);
      const both = p !== undefined && n !== undefined;
      planted.push(both ? toHectares(p) : null);
      natural.push(both ? toHectares(n) : null);
    }
    if (planted.every((value) => value === null)) {
      continue;
    }
    entities.push({
      code: row.code,
      iso2: iso2ForEntityCode(row.code),
      name: FAOSTAT_ENTITY_NAMES[row.code] ?? row.code,
      planted,
      natural,
    });
  }

  if (!entities.some(({ code }) => code === WORLD_ENTITY_CODE)) {
    throw new ProviderDataError('Forest composition response has no World');
  }
  entities.sort((a, b) =>
    a.code === WORLD_ENTITY_CODE
      ? -1
      : b.code === WORLD_ENTITY_CODE
        ? 1
        : a.name.localeCompare(b.name, 'en'),
  );

  const lastUpdated = file.lastModified ?? file.retrievedAt;

  return {
    data: {
      startYear: FOREST_COMPOSITION_START_YEAR,
      endYear,
      unit: FOREST_COMPOSITION_UNIT,
      dataset: { name: FOREST_COMPOSITION_DATASET_NAME, version: lastUpdated.slice(0, 10) },
      origin: FAOSTAT_ORIGIN,
      entities,
    },
    lastUpdated,
  };
}

@Injectable()
export class ForestCompositionService {
  constructor(
    private readonly faostat: FaostatClient,
    private readonly providerStatus: FaostatStatus,
    private readonly snapshots: ProviderSnapshotService,
  ) {
    this.providerStatus.registerCategory(REFORESTATION_CATEGORY);
  }

  /** Planted and naturally regenerating forest, resolved through its own snapshot. */
  getForestComposition(): Promise<Snapshotted<ForestCompositionResult>> {
    return this.snapshots.resolve(REFORESTATION_SNAPSHOT_KEYS.forestComposition, () =>
      this.assemble(),
    );
  }

  private async assemble(): Promise<ForestCompositionResult> {
    const file = await this.faostat.getLandUse();
    const result = buildForestCompositionData(file);
    this.providerStatus.recordFile(file);

    return result;
  }
}
