import 'server-only';

import { fetchProviderPayloadFromBff, type ProviderPayloadResult } from '@/lib/bffFetch';
import { hasStrings, isCreditedOrigin, isDataSourceOrigin } from '@/lib/payloadGuards';
import {
  PLASTIC_FATE_IDS,
  PLASTIC_SCENARIO_IDS,
  PLASTIC_WORLD_REGION_ID,
  WORLD_ENTITY_CODE,
} from '@eco-metrics/shared';
import type {
  ApiResponseMeta,
  PlasticCountriesData,
  PlasticLeakageData,
  PlasticOutlookData,
  PlasticWasteData,
  PlasticsUseData,
} from '@eco-metrics/shared';

export interface PlasticPollutionPayload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** Mirrors `OECD_PUBLISHER.provider` in the API: the bundled Global Plastics Outlook data. */
export const OECD_PROVIDER_NAME = 'OECD';

type Fields = Record<string, unknown>;

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** True for exactly `length` finite numbers: the bundled series have no gaps. */
function isNumberArray(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length && value.every(isFiniteNumber);
}

/** The number of years of a numeric, non-inverted range, or `undefined`. */
function yearLength(value: Fields): number | undefined {
  const { startYear, endYear } = value;
  if (!isFiniteNumber(startYear) || !isFiniteNumber(endYear) || endYear < startYear) {
    return undefined;
  }
  return endYear - startYear + 1;
}

function isPublication(value: unknown): boolean {
  return hasStrings(value, ['title', 'citation']);
}

function isNonEmptyList(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

/** The fields every OECD payload carries: a year range, the unit, the publication and the credit. */
function isOecdBase(data: unknown): data is Fields {
  return (
    isRecord(data) &&
    yearLength(data) !== undefined &&
    typeof data.unit === 'string' &&
    isPublication(data.dataset) &&
    isCreditedOrigin(data.origin)
  );
}

function isPlasticsUseData(data: unknown): data is PlasticsUseData {
  if (!isOecdBase(data)) {
    return false;
  }
  const length = yearLength(data) as number;
  const { world, applications } = data;
  return (
    isRecord(world) &&
    isNumberArray(world.use, length) &&
    isNumberArray(world.primary, length) &&
    isNumberArray(world.secondary, length) &&
    isNonEmptyList(applications) &&
    applications.every(
      (application) =>
        isRecord(application) &&
        hasStrings(application, ['id', 'name']) &&
        isNumberArray(application.values, length),
    )
  );
}

function isWasteRegions(data: Fields, length: number): boolean {
  const { regions } = data;
  return (
    isNonEmptyList(regions) &&
    isRecord(regions[0]) &&
    regions[0].id === PLASTIC_WORLD_REGION_ID &&
    regions.every(
      (region) =>
        isRecord(region) &&
        hasStrings(region, ['id', 'name']) &&
        PLASTIC_FATE_IDS.every((fate) => isNumberArray(region[fate], length)),
    )
  );
}

function isWasteData(data: unknown): data is PlasticWasteData {
  return isOecdBase(data) && isWasteRegions(data, yearLength(data) as number);
}

function isLeakageData(data: unknown): data is PlasticLeakageData {
  if (!isOecdBase(data)) {
    return false;
  }
  const length = yearLength(data) as number;
  const { regions, environment, garbagePatch, floatingPlastic } = data;
  return (
    isNonEmptyList(regions) &&
    isRecord(regions[0]) &&
    regions[0].id === PLASTIC_WORLD_REGION_ID &&
    regions.every(
      (region) =>
        isRecord(region) &&
        hasStrings(region, ['id', 'name']) &&
        ['toWater', 'toOcean', 'riversStock', 'oceanStock'].every((key) =>
          isNumberArray(region[key], length),
        ),
    ) &&
    isRecord(environment) &&
    isFiniteNumber(environment.year) &&
    isNonEmptyList(environment.regions) &&
    environment.regions.some(
      (region) => isRecord(region) && region.id === PLASTIC_WORLD_REGION_ID,
    ) &&
    environment.regions.every(
      (region) =>
        isRecord(region) &&
        typeof region.id === 'string' &&
        isFiniteNumber(region.macro) &&
        isFiniteNumber(region.micro),
    ) &&
    isRecord(garbagePatch) &&
    [
      'massTonnes',
      'areaKm2',
      'fishingNetShare',
      'microplasticPieceShare',
      'microplasticMassShare',
    ].every((key) => isFiniteNumber(garbagePatch[key])) &&
    Array.isArray(garbagePatch.rangeTonnes) &&
    garbagePatch.rangeTonnes.length === 2 &&
    garbagePatch.rangeTonnes.every(isFiniteNumber) &&
    isDataSourceOrigin(garbagePatch.origin) &&
    isRecord(floatingPlastic) &&
    isFiniteNumber(floatingPlastic.massTonnes) &&
    isFiniteNumber(floatingPlastic.year) &&
    isDataSourceOrigin(floatingPlastic.origin)
  );
}

function isNumberOrNull(value: unknown): boolean {
  return value === null || isFiniteNumber(value);
}

function isCountriesData(data: unknown): data is PlasticCountriesData {
  if (!isRecord(data)) {
    return false;
  }
  const { year, unit, perCapitaUnit, dataset, origin, openBurningShare, entities } = data;
  return (
    isFiniteNumber(year) &&
    typeof unit === 'string' &&
    typeof perCapitaUnit === 'string' &&
    hasStrings(dataset, ['name', 'version']) &&
    isCreditedOrigin(origin) &&
    isFiniteNumber(openBurningShare) &&
    isNonEmptyList(entities) &&
    entities.every(
      (entity) =>
        isRecord(entity) &&
        hasStrings(entity, ['code', 'name']) &&
        (typeof entity.iso2 === 'string' || entity.iso2 === null) &&
        isNumberOrNull(entity.total) &&
        isNumberOrNull(entity.perCapita) &&
        isNumberOrNull(entity.wastePerCapita),
    ) &&
    entities.some((entity) => isRecord(entity) && entity.code === WORLD_ENTITY_CODE)
  );
}

function isOutlookData(data: unknown): data is PlasticOutlookData {
  if (!isOecdBase(data)) {
    return false;
  }
  const length = yearLength(data) as number;
  const { scenarios } = data;
  return (
    Array.isArray(scenarios) &&
    scenarios.length === PLASTIC_SCENARIO_IDS.length &&
    scenarios.every(
      (scenario, index) =>
        isRecord(scenario) &&
        scenario.id === PLASTIC_SCENARIO_IDS[index] &&
        typeof scenario.name === 'string' &&
        ['waste', 'leakage', 'leakageMacro', 'leakageMicro', 'oceanStock', 'use'].every((key) =>
          isNumberArray(scenario[key], length),
        ),
    )
  );
}

/** World plastics use by year and application (OECD, bundled by the API). */
export async function getPlasticsUse(): Promise<
  ProviderPayloadResult<PlasticPollutionPayload<PlasticsUseData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/plastic-pollution/plastics-use',
    label: 'Plastics use data',
    isData: isPlasticsUseData,
  });
}

/** Plastic waste by end-of-life fate, World and the 15 OECD regions. */
export async function getPlasticWaste(): Promise<
  ProviderPayloadResult<PlasticPollutionPayload<PlasticWasteData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/plastic-pollution/waste',
    label: 'Plastic waste data',
    isData: isWasteData,
  });
}

/** Leakage into nature, rivers and the ocean, with the cited garbage patch and floating plastic. */
export async function getPlasticLeakage(): Promise<
  ProviderPayloadResult<PlasticPollutionPayload<PlasticLeakageData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/plastic-pollution/leakage',
    label: 'Plastic leakage data',
    isData: isLeakageData,
  });
}

/** Plastic pollution by country in 2020 (Cottom et al. through Our World in Data). */
export async function getPlasticCountries(): Promise<
  ProviderPayloadResult<PlasticPollutionPayload<PlasticCountriesData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/plastic-pollution/countries',
    label: 'Plastic pollution by country data',
    isData: isCountriesData,
  });
}

/** The three scenarios to 2060 (OECD, bundled by the API). */
export async function getPlasticOutlook(): Promise<
  ProviderPayloadResult<PlasticPollutionPayload<PlasticOutlookData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/plastic-pollution/outlook',
    label: 'Plastic outlook data',
    isData: isOutlookData,
  });
}

export { isCountriesData, isLeakageData, isOutlookData, isPlasticsUseData, isWasteData };
