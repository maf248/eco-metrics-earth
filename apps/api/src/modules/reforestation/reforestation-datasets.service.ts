import { join } from 'node:path';

import { Inject, Injectable } from '@nestjs/common';

import type {
  ApiResponse,
  DataSourceOrigin,
  DataSourcePublication,
  DataSourcePublisher,
  MangrovesData,
  RestorationData,
} from '@eco-metrics/shared';

import {
  GLOBAL_MANGROVE_WATCH_PUBLISHER,
  REFORESTATION_RESTORATION_PUBLISHER,
} from '../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../data-sources/data-source-contributor';

import {
  type ReforestationFiles,
  loadReforestationFiles,
} from './reforestation-datasets.validation';
import {
  MANGROVES_DATASET_NAME,
  MANGROVES_LICENSE,
  MANGROVES_ORIGIN,
  MANGROVES_PUBLISHED_YEAR,
  MANGROVES_UNIT,
  OPEN_LICENSE_NAMES,
  POTAPOV_ORIGIN,
  POTAPOV_PUBLISHED_YEAR,
  REFORESTATION_CATALOG_IDS,
  REFORESTATION_CATEGORY,
} from './reforestation.constants';

/** Injection token of the folder the three bundled files are read from. */
export const REFORESTATION_DATA_DIR = Symbol('REFORESTATION_DATA_DIR');

/** The folder of the files that ship with the module (copied beside the bundle on build). */
export const DEFAULT_REFORESTATION_DATA_DIR = join(__dirname, 'data');

/** The year in parentheses a citation carries. */
function citationYear({ citation }: DataSourceOrigin): number {
  const year = /\((\d{4})\)/.exec(citation ?? '')?.[1];
  if (year === undefined) {
    throw new Error(`The citation "${citation}" has no year in parentheses.`);
  }
  return Number(year);
}

function assertCitationYear(origin: DataSourceOrigin, year: number): void {
  if (citationYear(origin) !== year) {
    throw new Error(
      `The citation "${origin.citation}" does not carry its year (${year}) in parentheses.`,
    );
  }
}

/**
 * The bundled reforestation data, loaded once: the cited figures, the Potapov et al. tree cover
 * change and the Global Mangrove Watch mangroves. A missing or malformed file stops the boot. The
 * `restoration` and `mangroves` endpoints are slices of these files and never call a provider, so
 * neither answers `502` or `stale`.
 */
@DataSourceContributor()
@Injectable()
export class ReforestationDatasetsService implements DataSourceContributorProvider {
  private readonly files: ReforestationFiles;

  constructor(@Inject(REFORESTATION_DATA_DIR) dataDir: string) {
    this.files = loadReforestationFiles(dataDir);
    assertCitationYear(POTAPOV_ORIGIN, POTAPOV_PUBLISHED_YEAR);
    assertCitationYear(MANGROVES_ORIGIN, MANGROVES_PUBLISHED_YEAR);
    for (const { origin } of this.citedFigures()) {
      citationYear(origin);
    }
  }

  getRestoration(): ApiResponse<RestorationData> {
    const { cited, potapov } = this.files;
    const { retrieved, dataset, ...rest } = potapov;

    return this.envelope(
      REFORESTATION_RESTORATION_PUBLISHER,
      {
        ...cited,
        treeCoverChange: {
          dataset: { name: dataset.name, version: dataset.version },
          ...rest,
          origin: POTAPOV_ORIGIN,
        },
      },
      retrieved,
    );
  }

  getMangroves(): ApiResponse<MangrovesData> {
    const { mangroves } = this.files;

    return this.envelope(
      GLOBAL_MANGROVE_WATCH_PUBLISHER,
      {
        startYear: mangroves.startYear,
        endYear: mangroves.endYear,
        unit: MANGROVES_UNIT,
        dataset: { name: MANGROVES_DATASET_NAME, version: mangroves.version },
        origin: MANGROVES_ORIGIN,
        entities: mangroves.entities,
        restoration: mangroves.restoration,
      },
      mangroves.retrieved,
    );
  }

  getDataSources(): DataSourceContribution[] {
    const { potapov, mangroves } = this.files;

    return [
      {
        kind: 'dataset',
        source: {
          id: REFORESTATION_CATALOG_IDS.potapov,
          name: 'Net tree cover change 2000 to 2020 (Potapov et al.)',
          description:
            'Tree cover gain, loss and net change by country from 2000 to 2020, from Landsat, ' +
            'accessed through Global Nature Watch.',
          categories: [REFORESTATION_CATEGORY],
          publications: [
            {
              citation: POTAPOV_ORIGIN.citation as string,
              url: POTAPOV_ORIGIN.url,
              publishedYear: POTAPOV_PUBLISHED_YEAR,
              entryCount: potapov.countries.length,
              license: POTAPOV_ORIGIN.license,
            },
          ],
        },
      },
      {
        kind: 'dataset',
        source: {
          id: REFORESTATION_CATALOG_IDS.mangroves,
          name: 'Mangrove extent, gain and loss (Global Mangrove Watch)',
          description:
            'Mangrove extent, gain and loss from 1985 for the World and every country with ' +
            'mangroves, mapped from satellites by Global Mangrove Watch.',
          categories: [REFORESTATION_CATEGORY],
          publications: [
            {
              citation: MANGROVES_ORIGIN.citation as string,
              url: MANGROVES_ORIGIN.url,
              publishedYear: MANGROVES_PUBLISHED_YEAR,
              entryCount: mangroves.entities.length - 1,
              license: MANGROVES_LICENSE,
            },
          ],
        },
      },
      {
        kind: 'dataset',
        source: {
          id: REFORESTATION_CATALOG_IDS.citedFigures,
          name: 'Reforestation figures cited from reports and papers',
          description:
            'Forest expansion and deforestation of the FAO assessment, restoration pledges, ' +
            'regeneration potential, forest carbon, recovery, plantations and the global tree ' +
            'count, cited from their sources and not modified.',
          categories: [REFORESTATION_CATEGORY],
          publications: this.citedFigures().map(({ origin }) => this.publication(origin)),
        },
      },
    ];
  }

  private citedFigures(): { origin: DataSourceOrigin }[] {
    const { fra, pledges, potential, carbon, recovery, plantations, trees } = this.files.cited;
    return [fra, pledges, potential, carbon, recovery, plantations, trees];
  }

  /** A cited work, with a license only when it is an open one. */
  private publication(origin: DataSourceOrigin): DataSourcePublication {
    return {
      citation: origin.citation as string,
      url: origin.url,
      publishedYear: citationYear(origin),
      entryCount: 1,
      ...(OPEN_LICENSE_NAMES.includes(origin.license.name) ? { license: origin.license } : {}),
    };
  }

  private envelope<T>(publisher: DataSourcePublisher, data: T, retrieved: string): ApiResponse<T> {
    return {
      success: true,
      data,
      status: 200,
      meta: {
        source: { ...publisher, lastUpdated: retrieved },
        // A bundled dataset has no fetch: it is as fresh as the day its file was retrieved.
        fetchedAt: `${retrieved}T00:00:00.000Z`,
      },
    };
  }
}
