import 'server-only';

import { fetchProviderPayloadFromBff, type ProviderPayloadResult } from '@/lib/bffFetch';
import {
  hasStrings,
  isDataSourceOrigin,
  isNumberOrNullArray,
  isYearAlignedCountryData,
} from '@/lib/payloadGuards';
import { AIR_POLLUTANT_IDS, PM25_SOURCE_IDS, WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type {
  AirEmissionsData,
  ApiResponseMeta,
  LifeExpectancyData,
  Pm25Data,
  Pm25ExposureData,
  Pm25SourcesData,
} from '@eco-metrics/shared';

export interface AirQualityPayload<T> {
  data: T;
  meta: ApiResponseMeta;
}

type AirQualityResult<T> = Promise<ProviderPayloadResult<AirQualityPayload<T>>>;

function hasLiveDataset(data: unknown): boolean {
  const { unit, dataset, origin } = data as Record<string, unknown>;
  return (
    typeof unit === 'string' &&
    hasStrings(dataset, ['name', 'version']) &&
    isDataSourceOrigin(origin)
  );
}

function hasPublication(data: unknown): boolean {
  return hasStrings((data as Record<string, unknown>).dataset, ['title', 'citation']);
}

/** True for a list of `{ id, ... }` items with the given ids, in order, whose keys are strings. */
function hasItemsInOrder(items: unknown, ids: readonly string[], keys: string[]): boolean {
  return (
    Array.isArray(items) &&
    items.length === ids.length &&
    items.every(
      (item: unknown, index) =>
        hasStrings(item, ['id', ...keys]) && (item as { id: string }).id === ids[index],
    )
  );
}

function isPm25Data(data: unknown): data is Pm25Data {
  return isYearAlignedCountryData(data, ['pm25']) && hasLiveDataset(data);
}

function isAirEmissionsData(data: unknown): data is AirEmissionsData {
  return (
    isYearAlignedCountryData(data, AIR_POLLUTANT_IDS) &&
    hasLiveDataset(data) &&
    hasItemsInOrder((data as unknown as AirEmissionsData).pollutants, AIR_POLLUTANT_IDS, ['name'])
  );
}

function isLifeExpectancyData(data: unknown): data is LifeExpectancyData {
  return (
    isYearAlignedCountryData(data, ['yearsLost']) &&
    hasPublication(data) &&
    data.entities.every(
      (entity) => typeof (entity as unknown as Record<string, unknown>).population === 'number',
    )
  );
}

function isExposureData(data: unknown): data is Pm25ExposureData {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const { startYear, endYear, aboveGuideline, aboveExtreme } = data as Record<string, unknown>;
  if (typeof startYear !== 'number' || typeof endYear !== 'number') {
    return false;
  }
  return (
    hasPublication(data) &&
    [aboveGuideline, aboveExtreme].every(
      (shares) =>
        isNumberOrNullArray(shares, endYear - startYear + 1) &&
        !(shares as (number | null)[]).includes(null),
    )
  );
}

function isSourcesData(data: unknown): data is Pm25SourcesData {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const { year, sources, entities } = data as Record<string, unknown>;
  return (
    typeof year === 'number' &&
    hasPublication(data) &&
    hasItemsInOrder(sources, PM25_SOURCE_IDS, ['name', 'description']) &&
    Array.isArray(entities) &&
    entities.some((entity: unknown) => (entity as { code?: string })?.code === WORLD_ENTITY_CODE) &&
    entities.every((entity: unknown) => {
      if (!hasStrings(entity, ['code', 'name'])) {
        return false;
      }
      const { iso2, shares } = entity as Record<string, unknown>;
      return (
        (typeof iso2 === 'string' || iso2 === null) &&
        typeof shares === 'object' &&
        shares !== null &&
        PM25_SOURCE_IDS.every((id) => typeof (shares as Record<string, unknown>)[id] === 'number')
      );
    })
  );
}

/**
 * The five air quality reads. Each resolves `provider-unavailable` when the BFF reports that its
 * provider is down and it holds no snapshot, and throws on any other failure.
 */
export function getPm25(): AirQualityResult<Pm25Data> {
  return fetchProviderPayloadFromBff({
    path: '/air-quality/pm25',
    label: 'PM2.5 data',
    isData: isPm25Data,
  });
}

export function getAirEmissions(): AirQualityResult<AirEmissionsData> {
  return fetchProviderPayloadFromBff({
    path: '/air-quality/emissions',
    label: 'Air pollutant emissions data',
    isData: isAirEmissionsData,
  });
}

export function getLifeExpectancy(): AirQualityResult<LifeExpectancyData> {
  return fetchProviderPayloadFromBff({
    path: '/air-quality/life-expectancy',
    label: 'Life expectancy data',
    isData: isLifeExpectancyData,
  });
}

export function getPm25Exposure(): AirQualityResult<Pm25ExposureData> {
  return fetchProviderPayloadFromBff({
    path: '/air-quality/exposure',
    label: 'PM2.5 exposure data',
    isData: isExposureData,
  });
}

export function getPm25Sources(): AirQualityResult<Pm25SourcesData> {
  return fetchProviderPayloadFromBff({
    path: '/air-quality/sources',
    label: 'PM2.5 sources data',
    isData: isSourcesData,
  });
}
