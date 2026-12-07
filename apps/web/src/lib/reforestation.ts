import 'server-only';

import { fetchProviderPayloadFromBff, type ProviderPayloadResult } from '@/lib/bffFetch';
import {
  hasStrings,
  isCreditedOrigin,
  isDataSourceOrigin,
  isNumberOrNullArray,
  isYearAlignedCountryData,
} from '@/lib/payloadGuards';
import { FOREST_EXPANSION_PERIOD_IDS, WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type {
  ApiResponseMeta,
  ForestCompositionData,
  ForestExpansionData,
  MangrovesData,
  RestorationData,
} from '@eco-metrics/shared';

export interface ReforestationPayload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** Mirrors `FAOSTAT_PUBLISHER.provider` in the API; read when a `502` carries no `meta`. */
export const FAOSTAT_PROVIDER_NAME =
  'FAOSTAT (Food and Agriculture Organization of the United Nations)';
/** Mirrors `OWID_PUBLISHER.provider` in the API. */
export const OWID_PROVIDER_NAME = 'Our World in Data';
/** Mirrors `REFORESTATION_RESTORATION_PUBLISHER.provider` in the API: the bundled restoration data. */
export const RESTORATION_PROVIDER_NAME =
  'Potapov et al. (through Global Nature Watch) and cited publications';
/** Mirrors `GLOBAL_MANGROVE_WATCH_PUBLISHER.provider` in the API: the bundled mangrove data. */
export const MANGROVES_PROVIDER_NAME = 'Global Mangrove Watch';

type Fields = Record<string, unknown>;

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** True when the record has a finite number under every key. */
function hasNumbers(value: unknown, keys: readonly string[]): boolean {
  return isRecord(value) && keys.every((key) => isFiniteNumber(value[key]));
}

/** True for a pair of finite numbers (a range). */
function isNumberPair(value: unknown): boolean {
  return Array.isArray(value) && value.length === 2 && value.every(isFiniteNumber);
}

/** True for a number from 0 to 1 (a share). */
function isShare(value: unknown): boolean {
  return isFiniteNumber(value) && value >= 0 && value <= 1;
}

/** A cited figure: the numbers of the record and the origin it is credited to. */
function isCited(value: unknown, numbers: readonly string[]): value is Fields {
  return hasNumbers(value, numbers) && isDataSourceOrigin((value as Fields).origin);
}

function isForestCompositionData(data: unknown): data is ForestCompositionData {
  if (!isYearAlignedCountryData(data, ['planted', 'natural'])) {
    return false;
  }
  const { unit, dataset, origin } = data as unknown as Fields;
  return (
    typeof unit === 'string' && hasStrings(dataset, ['name', 'version']) && isCreditedOrigin(origin)
  );
}

function isForestExpansionData(data: unknown): data is ForestExpansionData {
  if (!isRecord(data)) {
    return false;
  }
  const { unit, periods, dataset, origin, entities } = data;
  if (
    typeof unit !== 'string' ||
    !hasStrings(dataset, ['name', 'version']) ||
    !isCreditedOrigin(origin) ||
    !Array.isArray(periods) ||
    periods.length === 0 ||
    !Array.isArray(entities) ||
    entities.length === 0
  ) {
    return false;
  }
  const knownPeriods = periods.every(
    (period: unknown) =>
      isRecord(period) &&
      FOREST_EXPANSION_PERIOD_IDS.some((id) => id === period.id) &&
      isFiniteNumber(period.startYear) &&
      isFiniteNumber(period.endYear) &&
      period.startYear < period.endYear,
  );
  return (
    knownPeriods &&
    entities.every(
      (entity: unknown) =>
        isRecord(entity) &&
        hasStrings(entity, ['code', 'name']) &&
        entity.code !== WORLD_ENTITY_CODE &&
        (typeof entity.iso2 === 'string' || entity.iso2 === null) &&
        ['expansion', 'afforestation', 'deforestation'].every((key) =>
          isNumberOrNullArray(entity[key], periods.length),
        ),
    )
  );
}

function isMangroveRestoration(value: unknown): boolean {
  return (
    value === null ||
    hasNumbers(value, ['year', 'restorableHectares', 'restorablePercent', 'potentialScore'])
  );
}

function isMangrovesData(data: unknown): data is MangrovesData {
  if (!isYearAlignedCountryData(data, ['extent', 'gain', 'loss'])) {
    return false;
  }
  const { unit, dataset, origin, restoration } = data as unknown as Fields;
  return (
    typeof unit === 'string' &&
    hasStrings(dataset, ['name', 'version']) &&
    isCreditedOrigin(origin) &&
    isMangroveRestoration(restoration)
  );
}

function isFraFigures(value: unknown): boolean {
  return (
    isRecord(value) &&
    isDataSourceOrigin(value.origin) &&
    Array.isArray(value.values) &&
    value.values.every(
      (item: unknown) =>
        isRecord(item) &&
        (item.measure === 'expansion' ||
          item.measure === 'deforestation' ||
          item.measure === 'netLoss') &&
        typeof item.period === 'string' &&
        isFiniteNumber(item.millionHectaresPerYear),
    )
  );
}

function isPledges(value: unknown): boolean {
  if (
    !isCited(value, [
      'documentedMillionHectares',
      'documentedCountries',
      'pledgedMillionHectares',
    ]) ||
    !isShare(value.documentedShare) ||
    typeof value.reportDate !== 'string'
  ) {
    return false;
  }
  const { largestCountry, bonnChallenge } = value;
  return (
    hasStrings(largestCountry, ['name', 'code']) &&
    hasNumbers(largestCountry, ['millionHectares']) &&
    hasNumbers(bonnChallenge, ['millionHectares', 'year'])
  );
}

function isPotential(value: unknown): boolean {
  return (
    isCited(value, ['millionHectares', 'gigatonnesCarbon', 'years']) &&
    isNumberPair(value.gigatonnesCarbonRange) &&
    isShare(value.topCountriesShare) &&
    Array.isArray(value.topCountries) &&
    value.topCountries.every((name: unknown) => typeof name === 'string')
  );
}

function isCarbon(value: unknown): boolean {
  return isCited(value, [
    'grossRemovals',
    'grossEmissions',
    'netSink',
    'startYear',
    'endYear',
    'removalsUncertainty',
  ]);
}

function isRecovery(value: unknown): boolean {
  return isCited(value, ['percent', 'years']) && isNumberPair(value.percentRange);
}

function isPlantations(value: unknown): boolean {
  return (
    isCited(value, ['naturalForestGigatonnesCarbon', 'pledgedMixGigatonnesCarbon', 'year']) &&
    isShare(value.plantationShare)
  );
}

function isTrees(value: unknown): boolean {
  return isCited(value, ['trees', 'perPerson', 'declinePercent']);
}

function isTreeCoverChange(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !hasNumbers(value, [
      'startYear',
      'endYear',
      'globalGain',
      'globalLoss',
      'globalNet',
      'netGainCountries',
    ]) ||
    typeof value.unit !== 'string' ||
    !hasStrings(value.dataset, ['name', 'version']) ||
    !isCreditedOrigin(value.origin)
  ) {
    return false;
  }
  const { countries } = value;
  return (
    Array.isArray(countries) &&
    countries.length > 0 &&
    countries.every(
      (country: unknown) =>
        isRecord(country) &&
        hasStrings(country, ['code', 'name']) &&
        hasNumbers(country, ['extent2000', 'gain', 'loss', 'net']),
    )
  );
}

function isRestorationData(data: unknown): data is RestorationData {
  return (
    isRecord(data) &&
    isFraFigures(data.fra) &&
    isPledges(data.pledges) &&
    isPotential(data.potential) &&
    isCarbon(data.carbon) &&
    isRecovery(data.recovery) &&
    isPlantations(data.plantations) &&
    isTrees(data.trees) &&
    isTreeCoverChange(data.treeCoverChange)
  );
}

/** Planted and naturally regenerating forest of the World and every country (FAOSTAT, live). */
export async function getForestComposition(): Promise<
  ProviderPayloadResult<ReforestationPayload<ForestCompositionData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/reforestation/forest-composition',
    label: 'Forest composition data',
    isData: isForestCompositionData,
  });
}

/** Forest expansion, afforestation and deforestation by country and period (FAO FRA 2025 through OWID). */
export async function getForestExpansion(): Promise<
  ProviderPayloadResult<ReforestationPayload<ForestExpansionData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/reforestation/forest-expansion',
    label: 'Forest expansion data',
    isData: isForestExpansionData,
  });
}

/** Cited figures and the net tree cover change by country (bundled by the API, never stale). */
export async function getRestoration(): Promise<
  ProviderPayloadResult<ReforestationPayload<RestorationData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/reforestation/restoration',
    label: 'Restoration data',
    isData: isRestorationData,
  });
}

/** Mangrove extent, gain and loss of the World and every country with data (bundled, never stale). */
export async function getMangroves(): Promise<
  ProviderPayloadResult<ReforestationPayload<MangrovesData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/reforestation/mangroves',
    label: 'Mangrove data',
    isData: isMangrovesData,
  });
}

export { isForestCompositionData, isForestExpansionData, isMangrovesData, isRestorationData };
