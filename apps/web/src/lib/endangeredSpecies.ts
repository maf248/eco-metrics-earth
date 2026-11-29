import 'server-only';

import { fetchProviderPayloadFromBff, type ProviderPayloadResult } from '@/lib/bffFetch';
import {
  hasStrings,
  isCreditedOrigin,
  isNumberOrNullArray,
  isDataSourceOrigin,
} from '@/lib/payloadGuards';
import { IUCN_CATEGORY_CODES, SPECIES_GROUP_IDS, THREATENED_GROUP_IDS } from '@eco-metrics/shared';
import type {
  ApiResponseMeta,
  LivingPlanetIndexData,
  RedListData,
  ThreatenedByCountryData,
} from '@eco-metrics/shared';

/** A payload of one section of the page with its response meta. */
export interface EndangeredSpeciesPayload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** The only year the World Bank series is read for; the API validates it and so does the page. */
export const THREATENED_SPECIES_YEAR = 2022;

type Fields = Record<string, unknown>;

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Eight non-negative whole counts, one per Red List category. */
function isCategoryCounts(value: unknown): boolean {
  return isRecord(value) && IUCN_CATEGORY_CODES.every((code) => isCount(value[code]));
}

function isRedListGroups(groups: unknown): boolean {
  return (
    Array.isArray(groups) &&
    groups.length === SPECIES_GROUP_IDS.length &&
    groups.every(
      (group: unknown, index) =>
        hasStrings(group, ['id', 'name']) &&
        (group as Fields).id === SPECIES_GROUP_IDS[index] &&
        isCategoryCounts((group as Fields).counts),
    )
  );
}

/** The IUCN Red List counts: eight groups in their fixed order and a credited origin. */
export function isRedListData(data: unknown): data is RedListData {
  if (!isRecord(data)) {
    return false;
  }
  const { dataset, counts, groups, origin } = data;
  return (
    hasStrings(dataset, ['title', 'doi', 'url', 'publishedAt']) &&
    isCategoryCounts(counts) &&
    isRedListGroups(groups) &&
    isCreditedOrigin(origin)
  );
}

function isLivingPlanetIndexRegion(region: unknown, length: number): boolean {
  return (
    isRecord(region) &&
    hasStrings(region, ['code', 'name']) &&
    isNumberOrNullArray(region.central, length) &&
    isNumberOrNullArray(region.lower, length) &&
    isNumberOrNullArray(region.upper, length)
  );
}

/** The Living Planet Index: year-aligned arrays per region, the World first, a credited origin. */
export function isLivingPlanetIndexData(data: unknown): data is LivingPlanetIndexData {
  if (!isRecord(data)) {
    return false;
  }
  const { startYear, endYear, baseYear, unit, regions, origin } = data;
  if (
    typeof startYear !== 'number' ||
    typeof endYear !== 'number' ||
    typeof baseYear !== 'number' ||
    endYear < startYear ||
    typeof unit !== 'string' ||
    !Array.isArray(regions) ||
    regions.length === 0
  ) {
    return false;
  }
  const length = endYear - startYear + 1;
  return (
    regions.every((region: unknown) => isLivingPlanetIndexRegion(region, length)) &&
    (regions[0] as Fields).code === 'world' &&
    isCreditedOrigin(origin)
  );
}

function isThreatenedCountry(country: unknown): boolean {
  return (
    isRecord(country) &&
    hasStrings(country, ['code', 'name']) &&
    THREATENED_GROUP_IDS.every((id) => country[id] === null || isCount(country[id]))
  );
}

/** The World Bank counts: reported values per country for 2022 and the credited origins. */
export function isThreatenedByCountryData(data: unknown): data is ThreatenedByCountryData {
  if (!isRecord(data)) {
    return false;
  }
  const { year, countries, origins } = data;
  return (
    year === THREATENED_SPECIES_YEAR &&
    Array.isArray(countries) &&
    countries.length > 0 &&
    countries.every(isThreatenedCountry) &&
    Array.isArray(origins) &&
    origins.length > 0 &&
    origins.every(isDataSourceOrigin)
  );
}

/**
 * Fetches the IUCN Red List counts (GBIF). Resolves `provider-unavailable` when the BFF reports
 * that its provider is down and it holds no snapshot; throws on any other failure.
 */
export async function getRedList(): Promise<
  ProviderPayloadResult<EndangeredSpeciesPayload<RedListData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/endangered-species/red-list',
    label: 'Red List data',
    isData: isRedListData,
  });
}

/** Fetches the Living Planet Index (Our World in Data), with the same failure contract. */
export async function getLivingPlanetIndex(): Promise<
  ProviderPayloadResult<EndangeredSpeciesPayload<LivingPlanetIndexData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/endangered-species/living-planet-index',
    label: 'Living Planet Index data',
    isData: isLivingPlanetIndexData,
  });
}

/** Fetches the threatened species by country (World Bank), with the same failure contract. */
export async function getThreatenedByCountry(): Promise<
  ProviderPayloadResult<EndangeredSpeciesPayload<ThreatenedByCountryData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/endangered-species/threatened-by-country',
    label: 'Threatened species by country data',
    isData: isThreatenedByCountryData,
  });
}
