import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Injectable } from '@nestjs/common';

import type {
  ApiResponse,
  GlacierGlobalMassChangeData,
  GlacierRegionsData,
} from '@eco-metrics/shared';

import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../data-sources/data-source-contributor';
import { WGMS_LICENSE } from '../providers/wgms/wgms.constants';

import { type GlambieFile, isGlambieFile } from './glacier-melting-datasets.validation';
import {
  GLACIER_MELTING_CATEGORY,
  GLAMBIE_DATASET,
  GLAMBIE_REGION_NAMES,
} from './glacier-melting.constants';

function loadDataset(file: string): GlambieFile {
  const filePath = join(__dirname, 'data', file);

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to load glacier melting data from ${filePath}: ${message}`, {
      cause: error,
    });
  }

  if (!isGlambieFile(parsed)) {
    throw new Error(`Failed to load glacier melting data from ${filePath}: unexpected shape.`);
  }
  return parsed;
}

/**
 * The bundled GlaMBIE dataset, loaded once; a missing or malformed file stops the boot. Both
 * endpoints are slices of one file and never call a provider, so neither answers `502` or `stale`.
 */
@DataSourceContributor()
@Injectable()
export class GlacierMeltingDatasetsService implements DataSourceContributorProvider {
  private readonly glambie: GlambieFile = loadDataset(GLAMBIE_DATASET.file);

  getGlobalMassChange(): ApiResponse<GlacierGlobalMassChangeData> {
    const { startYear, endYear, global } = this.glambie;

    return this.envelope({
      startYear,
      endYear,
      dataset: GLAMBIE_DATASET.publication,
      gt: global.gt,
      gtError: global.gtError,
      mwe: global.mwe,
    });
  }

  getRegions(): ApiResponse<GlacierRegionsData> {
    const { startYear, endYear, regions } = this.glambie;

    return this.envelope({
      startYear,
      endYear,
      dataset: GLAMBIE_DATASET.publication,
      regions: regions.map((region) => ({
        ...region,
        name: GLAMBIE_REGION_NAMES[region.number - 1],
      })),
    });
  }

  getDataSources(): DataSourceContribution[] {
    const { startYear, endYear, regions } = this.glambie;

    return [
      {
        kind: 'dataset',
        source: {
          id: GLAMBIE_DATASET.id,
          name: GLAMBIE_DATASET.name,
          description:
            `Annual glacier mass change of the world and of ${regions.length} glacier regions, ` +
            `${startYear}–${endYear}, from the Glacier Mass Balance Intercomparison Exercise.`,
          categories: [GLACIER_MELTING_CATEGORY],
          publications: [
            {
              citation: GLAMBIE_DATASET.publication.citation,
              url: GLAMBIE_DATASET.publisher.sourceUrl,
              publishedYear: GLAMBIE_DATASET.publishedYear,
              entryCount: regions.length,
              license: WGMS_LICENSE,
            },
          ],
        },
      },
    ];
  }

  private envelope<T>(data: T): ApiResponse<T> {
    const { lastUpdated, retrieved } = this.glambie;

    return {
      success: true,
      data,
      status: 200,
      meta: {
        source: { ...GLAMBIE_DATASET.publisher, lastUpdated },
        // A static dataset has no fetch: it is as fresh as the day its files were retrieved.
        fetchedAt: `${retrieved}T00:00:00.000Z`,
      },
    };
  }
}
