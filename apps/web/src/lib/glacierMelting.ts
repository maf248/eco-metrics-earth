import 'server-only';

import { fetchProviderPayloadFromBff, type ProviderPayloadResult } from '@/lib/bffFetch';
import {
  hasStrings,
  isBaseline,
  isCreditedOrigin,
  isFiniteNumber,
  isIsoDate,
  isNonEmptyArray,
  isNumberArray,
  isNumberOrNullArray,
  isPublication,
  isRecord,
  yearLength,
} from '@/lib/payloadGuards';
import { SEA_ICE_HEMISPHERE_IDS } from '@eco-metrics/shared';
import type {
  ApiResponseMeta,
  GlacierGlobalMassChangeData,
  GlacierRegionsData,
  ReferenceGlaciersData,
  SeaIceData,
} from '@eco-metrics/shared';

export interface GlacierPayload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** The sea ice series has one slot per calendar day of a leap year. */
const DAILY_SLOTS = 366;

/** A year range stated by its own fields, as `annual` and `september` of the sea ice payload do. */
function isYearAlignedBlock(value: unknown, keys: readonly string[]): boolean {
  if (!isRecord(value)) {
    return false;
  }
  const length = yearLength(value);
  return length !== undefined && keys.every((key) => isNumberOrNullArray(value[key], length));
}

function isSeaIceDay(value: unknown): boolean {
  return (
    isRecord(value) &&
    isIsoDate(value.date) &&
    isFiniteNumber(value.extent) &&
    isFiniteNumber(value.climatology)
  );
}

function isSeaIceHemisphere(value: unknown, yearCount: number, expectedId: string): boolean {
  if (!isRecord(value)) {
    return false;
  }
  const { id, years, climatology, latest, record, recent, annual, september } = value;
  return (
    id === expectedId &&
    Array.isArray(years) &&
    years.length === yearCount &&
    years.every(
      (entry) =>
        isRecord(entry) &&
        typeof entry.year === 'number' &&
        isNumberOrNullArray(entry.values, DAILY_SLOTS),
    ) &&
    isNumberOrNullArray(climatology, DAILY_SLOTS) &&
    isSeaIceDay(latest) &&
    isSeaIceDay(record) &&
    isNonEmptyArray(recent) &&
    recent.every(isSeaIceDay) &&
    isYearAlignedBlock(annual, ['minimum', 'maximum']) &&
    isYearAlignedBlock(september, ['mean'])
  );
}

/** Sea ice: Arctic then Antarctic, each with 366-slot years, its extremes and its Septembers. */
function isSeaIceData(data: unknown): data is SeaIceData {
  if (!isRecord(data)) {
    return false;
  }
  const length = yearLength(data);
  const { unit, baseline, latestDate, hemispheres, origin } = data;
  return (
    length !== undefined &&
    typeof unit === 'string' &&
    isBaseline(baseline) &&
    isIsoDate(latestDate) &&
    Array.isArray(hemispheres) &&
    hemispheres.length === SEA_ICE_HEMISPHERE_IDS.length &&
    hemispheres.every((hemisphere, index) =>
      isSeaIceHemisphere(hemisphere, length, SEA_ICE_HEMISPHERE_IDS[index]),
    ) &&
    isCreditedOrigin(origin)
  );
}

/** The global series: three year-aligned arrays of finite numbers and the publication. */
function isGlobalMassChangeData(data: unknown): data is GlacierGlobalMassChangeData {
  if (!isRecord(data)) {
    return false;
  }
  const length = yearLength(data);
  return (
    length !== undefined &&
    isPublication(data.dataset) &&
    isNumberArray(data.gt, length) &&
    isNumberArray(data.gtError, length) &&
    isNumberArray(data.mwe, length)
  );
}

/** The regions: a non-empty list, each year-aligned with a number, an id and a name. */
function isRegionsData(data: unknown): data is GlacierRegionsData {
  if (!isRecord(data)) {
    return false;
  }
  const length = yearLength(data);
  return (
    length !== undefined &&
    isPublication(data.dataset) &&
    isNonEmptyArray(data.regions) &&
    data.regions.every(
      (region) =>
        isRecord(region) &&
        hasStrings(region, ['id', 'name']) &&
        typeof region.number === 'number' &&
        isNumberArray(region.gt, length) &&
        isNumberArray(region.mwe, length),
    )
  );
}

/** The reference glaciers: year-aligned counts, annual and cumulative values and the credit. */
function isReferenceGlaciersData(data: unknown): data is ReferenceGlaciersData {
  if (!isRecord(data)) {
    return false;
  }
  const length = yearLength(data);
  return (
    length !== undefined &&
    typeof data.referenceYear === 'number' &&
    isNumberArray(data.count, length) &&
    isNumberArray(data.annual, length) &&
    isNumberArray(data.cumulative, length) &&
    isCreditedOrigin(data.origin)
  );
}

/** Global glacier mass change per year (GlaMBIE, bundled by the API). */
export async function getGlacierGlobalMassChange(): Promise<
  ProviderPayloadResult<GlacierPayload<GlacierGlobalMassChangeData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/glacier-melting/global-mass-change',
    label: 'Global glacier mass change data',
    isData: isGlobalMassChangeData,
  });
}

/** Glacier mass change of the 19 GlaMBIE regions (bundled by the API). */
export async function getGlacierRegions(): Promise<
  ProviderPayloadResult<GlacierPayload<GlacierRegionsData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/glacier-melting/regions',
    label: 'Glacier regions data',
    isData: isRegionsData,
  });
}

/** Mean annual mass balance of the WGMS reference glaciers. */
export async function getReferenceGlaciers(): Promise<
  ProviderPayloadResult<GlacierPayload<ReferenceGlaciersData>>
> {
  return fetchProviderPayloadFromBff({
    path: '/glacier-melting/reference-glaciers',
    label: 'Reference glaciers data',
    isData: isReferenceGlaciersData,
  });
}

/** Daily Arctic and Antarctic sea ice extent (NSIDC Sea Ice Index). */
export async function getSeaIce(): Promise<ProviderPayloadResult<GlacierPayload<SeaIceData>>> {
  return fetchProviderPayloadFromBff({
    path: '/glacier-melting/sea-ice',
    label: 'Sea ice data',
    isData: isSeaIceData,
  });
}
