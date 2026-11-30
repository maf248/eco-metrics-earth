import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Injectable } from '@nestjs/common';

import type {
  ApiResponse,
  LifeExpectancyData,
  Pm25ExposureData,
  Pm25SourcesData,
} from '@eco-metrics/shared';

import {
  DataSourceContribution,
  DataSourceContributor,
  DataSourceContributorProvider,
} from '../data-sources/data-source-contributor';

import {
  EXPOSURE_DATASET,
  LIFE_EXPECTANCY_DATASET,
  PM25_SOURCES,
  SOURCES_DATASET,
  StaticDatasetDefinition,
} from './air-quality-datasets.constants';
import {
  DatasetDates,
  ExposureFile,
  LifeExpectancyFile,
  SourcesFile,
  isExposureFile,
  isLifeExpectancyFile,
  isSourcesFile,
} from './air-quality-datasets.validation';
import { AIR_QUALITY_CATEGORY, AIR_QUALITY_LICENSE } from './air-quality.constants';

function loadDataset<T>(file: string, isFile: (value: unknown) => value is T): T {
  const filePath = join(__dirname, 'data', file);

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to load air quality data from ${filePath}: ${message}`, {
      cause: error,
    });
  }

  if (!isFile(parsed)) {
    throw new Error(`Failed to load air quality data from ${filePath}: unexpected shape.`);
  }
  return parsed;
}

function envelope<T>(
  data: T,
  { publisher }: StaticDatasetDefinition,
  { lastUpdated, retrieved }: DatasetDates,
): ApiResponse<T> {
  return {
    success: true,
    data,
    status: 200,
    meta: {
      source: { ...publisher, lastUpdated },
      // A static dataset has no fetch: it is as fresh as the day its files were retrieved.
      fetchedAt: `${retrieved}T00:00:00.000Z`,
    },
  };
}

function contribution(
  { id, name, publisher, publication, publishedYear }: StaticDatasetDefinition,
  description: string,
  entryCount: number,
): DataSourceContribution {
  return {
    kind: 'dataset',
    source: {
      id,
      name,
      description,
      categories: [AIR_QUALITY_CATEGORY],
      publications: [
        {
          citation: publication.citation,
          url: publisher.sourceUrl,
          publishedYear,
          entryCount,
          license: AIR_QUALITY_LICENSE,
        },
      ],
    },
  };
}

/** The bundled datasets, loaded once; a missing or malformed file stops the boot. */
@DataSourceContributor()
@Injectable()
export class AirQualityDatasetsService implements DataSourceContributorProvider {
  private readonly lifeExpectancy: LifeExpectancyFile = loadDataset(
    LIFE_EXPECTANCY_DATASET.file,
    isLifeExpectancyFile,
  );
  private readonly exposure: ExposureFile = loadDataset(EXPOSURE_DATASET.file, isExposureFile);
  private readonly sources: SourcesFile = loadDataset(SOURCES_DATASET.file, isSourcesFile);

  getLifeExpectancy(): ApiResponse<LifeExpectancyData> {
    const { startYear, endYear, entities } = this.lifeExpectancy;
    const { publication: dataset } = LIFE_EXPECTANCY_DATASET;
    return envelope(
      { startYear, endYear, dataset, entities },
      LIFE_EXPECTANCY_DATASET,
      this.lifeExpectancy,
    );
  }

  getExposure(): ApiResponse<Pm25ExposureData> {
    const { startYear, endYear, aboveGuideline, aboveExtreme } = this.exposure;
    const { publication: dataset } = EXPOSURE_DATASET;
    return envelope(
      { startYear, endYear, dataset, aboveGuideline, aboveExtreme },
      EXPOSURE_DATASET,
      this.exposure,
    );
  }

  getSources(): ApiResponse<Pm25SourcesData> {
    const { year, entities } = this.sources;
    const { publication: dataset } = SOURCES_DATASET;
    return envelope(
      { year, dataset, sources: [...PM25_SOURCES], entities },
      SOURCES_DATASET,
      this.sources,
    );
  }

  getDataSources(): DataSourceContribution[] {
    const { lifeExpectancy, exposure, sources } = this;
    return [
      contribution(
        LIFE_EXPECTANCY_DATASET,
        `Years of life lost to PM2.5 from human activity in ${lifeExpectancy.entities.length - 1} places, ${lifeExpectancy.startYear}–${lifeExpectancy.endYear}.`,
        lifeExpectancy.entities.length - 1,
      ),
      contribution(
        EXPOSURE_DATASET,
        `Share of the world’s population above the WHO guideline for PM2.5 and above seven times it, ${exposure.startYear}–${exposure.endYear}.`,
        exposure.aboveGuideline.length,
      ),
      contribution(
        SOURCES_DATASET,
        `Where PM2.5 comes from in ${sources.entities.length - 1} countries, in ${sources.year}.`,
        sources.entities.length - 1,
      ),
    ];
  }
}
