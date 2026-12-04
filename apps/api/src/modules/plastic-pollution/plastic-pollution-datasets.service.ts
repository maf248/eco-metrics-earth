import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Injectable } from '@nestjs/common';

import { PLASTIC_SCENARIO_IDS } from '@eco-metrics/shared';
import type {
  ApiResponse,
  DataSourceOrigin,
  PlasticLeakageData,
  PlasticOutlookData,
  PlasticWasteData,
  PlasticsUseData,
} from '@eco-metrics/shared';

import { OECD_PUBLISHER } from '../../common/publishers/publishers';
import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../data-sources/data-source-contributor';

import {
  type CitedFiguresFile,
  type OecdFile,
  parseCitedFigures,
  parseOecdFile,
} from './plastic-pollution-datasets.validation';
import {
  OECD_OUTLOOK_DATASET,
  OECD_OUTLOOK_ORIGIN,
  OECD_OUTLOOK_PUBLICATION,
  OECD_PUBLISHED_YEAR,
  OECD_SCENARIOS_DATASET,
  OECD_SCENARIOS_ORIGIN,
  OECD_SCENARIOS_PUBLICATION,
  PLASTIC_APPLICATIONS,
  PLASTIC_CATALOG_IDS,
  PLASTIC_CITED_FIGURES_FILE,
  PLASTIC_LICENSE,
  PLASTIC_MASS_UNIT,
  PLASTIC_OECD_FILE,
  PLASTIC_POLLUTION_CATEGORY,
  PLASTIC_REGION_NAMES,
  PLASTIC_SCENARIO_NAMES,
} from './plastic-pollution.constants';

function loadFile<T>(file: string, parse: (value: unknown) => T): T {
  const filePath = join(__dirname, 'data', file);

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to load plastic pollution data from ${filePath}: ${message}`, {
      cause: error,
    });
  }

  try {
    return parse(parsed);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to load plastic pollution data from ${filePath}: ${message}`, {
      cause: error,
    });
  }
}

/** The year in parentheses a catalog citation carries, validated against the publication year. */
function assertCitationYear(citation: string, year: number): void {
  if (!citation.includes(`(${year})`)) {
    throw new Error(`The citation "${citation}" does not carry its year (${year}) in parentheses.`);
  }
}

/** The publication year of a cited origin: the year in parentheses of its citation. */
function citationYear({ citation }: DataSourceOrigin): number {
  const year = /\((\d{4})\)/.exec(citation ?? '')?.[1];
  if (year === undefined) {
    throw new Error(`The citation "${citation}" has no year in parentheses.`);
  }
  return Number(year);
}

/**
 * The bundled datasets, loaded once: the generated OECD file and the hand-maintained cited
 * figures. A missing or malformed file stops the boot. The four OECD endpoints are slices of one
 * file and never call a provider, so none answers `502` or `stale`.
 */
@DataSourceContributor()
@Injectable()
export class PlasticPollutionDatasetsService implements DataSourceContributorProvider {
  private readonly oecd: OecdFile = loadFile(PLASTIC_OECD_FILE, parseOecdFile);
  private readonly cited: CitedFiguresFile = loadFile(
    PLASTIC_CITED_FIGURES_FILE,
    parseCitedFigures,
  );

  constructor() {
    for (const { citation } of [OECD_OUTLOOK_PUBLICATION, OECD_SCENARIOS_PUBLICATION]) {
      assertCitationYear(citation, OECD_PUBLISHED_YEAR);
    }
    for (const { origin } of [this.cited.garbagePatch, this.cited.floatingPlastic]) {
      citationYear(origin);
    }
  }

  /** Share of the 2020 total burned in the open (Cottom et al.), for the countries payload. */
  getOpenBurningShare(): number {
    return this.cited.openBurningShare;
  }

  getPlasticsUse(): ApiResponse<PlasticsUseData> {
    const { startYear, endYear, use, primary, secondary, applications } = this.oecd.plasticsUse;

    return this.envelope({
      startYear,
      endYear,
      unit: PLASTIC_MASS_UNIT,
      dataset: OECD_OUTLOOK_DATASET,
      world: { use, primary, secondary },
      applications: applications.map(({ id, values }, index) => ({
        id,
        name: PLASTIC_APPLICATIONS[index].name,
        values,
      })),
      origin: OECD_OUTLOOK_ORIGIN,
    });
  }

  getWaste(): ApiResponse<PlasticWasteData> {
    const { startYear, endYear, regions } = this.oecd.waste;

    return this.envelope({
      startYear,
      endYear,
      unit: PLASTIC_MASS_UNIT,
      dataset: OECD_OUTLOOK_DATASET,
      regions: regions.map((region) => ({ ...region, name: PLASTIC_REGION_NAMES[region.id] })),
      origin: OECD_OUTLOOK_ORIGIN,
    });
  }

  getLeakage(): ApiResponse<PlasticLeakageData> {
    const { startYear, endYear, regions, environment } = this.oecd.leakage;

    return this.envelope({
      startYear,
      endYear,
      unit: PLASTIC_MASS_UNIT,
      dataset: OECD_OUTLOOK_DATASET,
      regions: regions.map((region) => ({ ...region, name: PLASTIC_REGION_NAMES[region.id] })),
      environment,
      garbagePatch: this.cited.garbagePatch,
      floatingPlastic: this.cited.floatingPlastic,
      origin: OECD_OUTLOOK_ORIGIN,
    });
  }

  getOutlook(): ApiResponse<PlasticOutlookData> {
    const { startYear, endYear, scenarios } = this.oecd.outlook;

    return this.envelope({
      startYear,
      endYear,
      unit: PLASTIC_MASS_UNIT,
      dataset: OECD_SCENARIOS_DATASET,
      scenarios: scenarios.map((scenario) => ({
        ...scenario,
        id: scenario.id as (typeof PLASTIC_SCENARIO_IDS)[number],
        name: PLASTIC_SCENARIO_NAMES[scenario.id as (typeof PLASTIC_SCENARIO_IDS)[number]],
      })),
      origin: OECD_SCENARIOS_ORIGIN,
    });
  }

  getDataSources(): DataSourceContribution[] {
    const { garbagePatch, floatingPlastic } = this.cited;
    const regionCount = this.oecd.waste.regions.length - 1;

    return [
      {
        kind: 'dataset',
        source: {
          id: PLASTIC_CATALOG_IDS.oecd,
          name: 'Plastics use, waste and leakage (OECD Global Plastics Outlook)',
          description:
            `Plastics use, waste by end-of-life fate and leakage into rivers and the ocean for ` +
            `${regionCount} regions, and three scenarios to 2060, modelled by the OECD.`,
          categories: [PLASTIC_POLLUTION_CATEGORY],
          publications: [OECD_OUTLOOK_PUBLICATION, OECD_SCENARIOS_PUBLICATION].map(
            ({ citation, url }) => ({
              citation,
              url,
              publishedYear: OECD_PUBLISHED_YEAR,
              entryCount: regionCount,
              license: PLASTIC_LICENSE,
            }),
          ),
        },
      },
      this.publication(
        PLASTIC_CATALOG_IDS.garbagePatch,
        'Great Pacific Garbage Patch',
        'Mass, area and composition of the plastic floating in the Great Pacific Garbage Patch.',
        garbagePatch.origin,
      ),
      this.publication(
        PLASTIC_CATALOG_IDS.floatingPlastic,
        'Floating plastic in the ocean',
        'Global mass of buoyant plastic in the ocean in 2020.',
        floatingPlastic.origin,
      ),
    ];
  }

  private publication(
    id: string,
    name: string,
    description: string,
    origin: DataSourceOrigin,
  ): DataSourceContribution {
    return {
      kind: 'dataset',
      source: {
        id,
        name,
        description,
        categories: [PLASTIC_POLLUTION_CATEGORY],
        publications: [
          {
            citation: origin.citation as string,
            url: origin.url,
            publishedYear: citationYear(origin),
            entryCount: 1,
            license: origin.license,
          },
        ],
      },
    };
  }

  private envelope<T>(data: T): ApiResponse<T> {
    const { lastUpdated, retrieved } = this.oecd;

    return {
      success: true,
      data,
      status: 200,
      meta: {
        source: { ...OECD_PUBLISHER, lastUpdated },
        // A static dataset has no fetch: it is as fresh as the day its files were retrieved.
        fetchedAt: `${retrieved}T00:00:00.000Z`,
      },
    };
  }
}
