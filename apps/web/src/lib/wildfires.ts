import 'server-only';

import { fetchProviderPayloadFromBff, type ProviderPayloadResult } from '@/lib/bffFetch';
import {
  hasNumbers,
  hasStrings,
  isCreditedOrigin,
  isNumberOrNullArray,
  isRecord,
  isYearAlignedCountryData,
  yearLength,
} from '@/lib/payloadGuards';
import { BURNED_LAND_COVER_IDS, WILDFIRE_WEEKS, WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type {
  ApiResponseMeta,
  BurnedAreaData,
  BurnedAreaToDateData,
  BurnedLandCoverData,
  WildfireEmissionsData,
} from '@eco-metrics/shared';

export interface WildfiresPayload<T> {
  data: T;
  meta: ApiResponseMeta;
}

type WildfiresResult<T> = Promise<ProviderPayloadResult<WildfiresPayload<T>>>;

/** What every wildfire payload carries: the dataset it comes from and the credited producer. */
function hasSource({ dataset, origin }: Record<string, unknown>): boolean {
  return hasStrings(dataset, ['name', 'version']) && isCreditedOrigin(origin);
}

function isBurnedAreaData(data: unknown): data is BurnedAreaData {
  return (
    isRecord(data) &&
    isYearAlignedCountryData(data, ['area', 'share']) &&
    hasSource(data) &&
    hasStrings(data.units, ['area', 'share']) &&
    isCreditedOrigin(data.landAreaOrigin)
  );
}

const WEEKLY_CURVES = ['current', 'previous', 'low', 'high'] as const;

function isWeeklyEntity(entity: unknown): boolean {
  return (
    isRecord(entity) &&
    hasStrings(entity, ['code', 'name']) &&
    (typeof entity.iso2 === 'string' || entity.iso2 === null) &&
    WEEKLY_CURVES.every((key) => isNumberOrNullArray(entity[key], WILDFIRE_WEEKS))
  );
}

function isBurnedAreaToDateData(data: unknown): data is BurnedAreaToDateData {
  return (
    isRecord(data) &&
    hasNumbers(data, ['year', 'previousYear', 'firstYear', 'lastWeek']) &&
    hasStrings(data, ['unit']) &&
    hasSource(data) &&
    Array.isArray(data.entities) &&
    data.entities.every(isWeeklyEntity) &&
    data.entities.some(({ code }) => code === WORLD_ENTITY_CODE)
  );
}

function isBurnedLandCoverData(data: unknown): data is BurnedLandCoverData {
  if (!isRecord(data)) {
    return false;
  }
  const length = yearLength(data);
  const { world } = data;
  return (
    length !== undefined &&
    hasStrings(data, ['unit']) &&
    hasSource(data) &&
    isRecord(world) &&
    BURNED_LAND_COVER_IDS.every((id) => isNumberOrNullArray(world[id], length))
  );
}

function isWildfireEmissionsData(data: unknown): data is WildfireEmissionsData {
  return (
    isRecord(data) &&
    isYearAlignedCountryData(data, ['co2']) &&
    hasStrings(data, ['unit']) &&
    hasSource(data)
  );
}

/**
 * Fetches the area burned per complete year. Resolves `provider-unavailable` when the BFF
 * reports that its provider is down and it holds no snapshot; throws on any other failure. The
 * other three reads have the same contract.
 */
export async function getBurnedArea(): WildfiresResult<BurnedAreaData> {
  return fetchProviderPayloadFromBff({
    path: '/wildfires/burned-area',
    label: 'Burned area data',
    isData: isBurnedAreaData,
  });
}

/** Fetches the area burned week by week in the latest year. */
export async function getBurnedAreaToDate(): WildfiresResult<BurnedAreaToDateData> {
  return fetchProviderPayloadFromBff({
    path: '/wildfires/year-to-date',
    label: 'Burned area to date',
    isData: isBurnedAreaToDateData,
  });
}

/** Fetches the area burned in the world by type of land. */
export async function getBurnedLandCover(): WildfiresResult<BurnedLandCoverData> {
  return fetchProviderPayloadFromBff({
    path: '/wildfires/land-cover',
    label: 'Burned land cover data',
    isData: isBurnedLandCoverData,
  });
}

/** Fetches the CO2 released by wildfires per complete year. */
export async function getWildfireEmissions(): WildfiresResult<WildfireEmissionsData> {
  return fetchProviderPayloadFromBff({
    path: '/wildfires/emissions',
    label: 'Wildfire emissions data',
    isData: isWildfireEmissionsData,
  });
}
