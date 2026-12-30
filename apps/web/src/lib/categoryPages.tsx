import { cacheLife } from 'next/cache';
import type { ComponentType } from 'react';

import {
  AirQualityContent,
  type AirQualityPayloads,
} from '@/components/air-quality/AirQualityContent';
import { Co2EmissionsContent } from '@/components/co2-emissions/Co2EmissionsContent';
import {
  DeforestationContent,
  type DeforestationPayloads,
} from '@/components/deforestation/DeforestationContent';
import {
  EndangeredSpeciesContent,
  type EndangeredSpeciesPayloads,
} from '@/components/endangered-species/EndangeredSpeciesContent';
import { EnergySourcesContent } from '@/components/energy-sources/EnergySourcesContent';
import {
  GlacierMeltingContent,
  type GlacierMeltingPayloads,
} from '@/components/glacier-melting/GlacierMeltingContent';
import { GlobalTemperatureContent } from '@/components/global-temperature/GlobalTemperatureContent';
import {
  OceanHealthContent,
  type OceanHealthPayloads,
} from '@/components/ocean-health/OceanHealthContent';
import {
  PlasticPollutionContent,
  type PlasticPollutionPayloads,
} from '@/components/plastic-pollution/PlasticPollutionContent';
import {
  ProviderBackedContent,
  type ProviderPageState,
  type ProviderPayload,
  type SectionState,
} from '@/components/ProviderBackedContent';
import {
  ReforestationContent,
  type ReforestationPayloads,
} from '@/components/reforestation/ReforestationContent';
import { WasteRecyclingContent } from '@/components/waste-recycling/WasteRecyclingContent';
import { WaterFootprintContent } from '@/components/water-footprint/WaterFootprintContent';
import { WildfiresContent, type WildfiresPayloads } from '@/components/wildfires/WildfiresContent';
import {
  getAirEmissions,
  getLifeExpectancy,
  getPm25,
  getPm25Exposure,
  getPm25Sources,
} from '@/lib/airQuality';
import { DEGRADED_REVALIDATE_SECONDS, type ProviderPayloadResult } from '@/lib/bffFetch';
import { getCo2Emissions } from '@/lib/co2Emissions';
import { getForestArea, getTreeCoverLoss } from '@/lib/deforestation';
import { getLivingPlanetIndex, getRedList, getThreatenedByCountry } from '@/lib/endangeredSpecies';
import { getEnergySources } from '@/lib/energySources';
import {
  getGlacierGlobalMassChange,
  getGlacierRegions,
  getReferenceGlaciers,
  getSeaIce,
} from '@/lib/glacierMelting';
import { getGlobalTemperature } from '@/lib/globalTemperature';
import {
  getOceanHeatContent,
  getOceanPh,
  getOceanSeaLevel,
  getOceanSst,
  getOceanSstAnomaly,
} from '@/lib/oceanHealth';
import {
  getPlasticCountries,
  getPlasticLeakage,
  getPlasticOutlook,
  getPlasticsUse,
  getPlasticWaste,
  OECD_PROVIDER_NAME,
} from '@/lib/plasticPollution';
import { evaluateFreshness, type FreshnessThresholds } from '@/lib/providerFreshness';
import {
  FAOSTAT_PROVIDER_NAME,
  getForestComposition,
  getForestExpansion,
  getMangroves,
  getRestoration,
  MANGROVES_PROVIDER_NAME,
  RESTORATION_PROVIDER_NAME,
} from '@/lib/reforestation';
import { reportSectionFailure } from '@/lib/sectionFailureReporter';
import { getWasteRecycling } from '@/lib/wasteRecycling';
import { getWaterFootprint } from '@/lib/waterFootprint';
import {
  getBurnedArea,
  getBurnedAreaToDate,
  getBurnedLandCover,
  getWildfireEmissions,
} from '@/lib/wildfires';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type { EcoCategory } from '@eco-metrics/shared';

/** How a category with live data loads and renders its page content. */
export interface CategoryPageDefinition<T = unknown> {
  /** Server-side data fetch. Errors propagate: nothing is rendered or cached from a failure. */
  load: () => Promise<T>;
  /** Server component rendering the fetched data below the common header. */
  Content: ComponentType<{ data: T }>;
  /** True for a result that must leave the cache in minutes (the provider is down). */
  isDegraded?: (data: T) => boolean;
  /**
   * ISO 8601 date the shown data last changed: `meta.source.lastUpdated`, unless a section
   * declares `dataDate`.
   */
  lastModified?: (data: T) => string | undefined;
}

/**
 * Keeps each entry type-safe (`load` and `Content` must agree on `T`) while the
 * registry stores them uniformly. The single cast is sound because the page only
 * ever passes a definition's own `load()` result to its own `Content`.
 */
export function defineCategoryPage<T>(
  definition: CategoryPageDefinition<T>,
): CategoryPageDefinition {
  return definition as unknown as CategoryPageDefinition;
}

/** The provider a category's data comes from, and how old its stored data may get. */
export interface ProviderCategoryOptions<P extends ProviderPayload> {
  provider: {
    /**
     * Shown when the provider is down and the BFF sent no `meta` to read the name from
     * (a `502`). Whenever `meta.source.provider` exists it is used instead.
     */
    name: string;
    /** Overrides `DEFAULT_FRESHNESS_THRESHOLDS` for this category. */
    freshness?: FreshnessThresholds;
  };
  /** Server-side read through `fetchProviderPayloadFromBff`. Other failures propagate. */
  load: () => Promise<ProviderPayloadResult<P>>;
  /** The category's own content, rendered for fresh and stale data. */
  Content: ComponentType<{ data: P }>;
}

/**
 * Turns one provider read into what its page (or section) shows. Freshness is evaluated here,
 * once and on the server, so rendering stays pure: a payload is `fresh`, shown under a notice, or
 * too old to show; a provider `502` with no snapshot is `unavailable` without a payload.
 */
export function resolveProviderPageState<P extends ProviderPayload>(
  result: ProviderPayloadResult<P>,
  provider: ProviderCategoryOptions<P>['provider'],
): ProviderPageState<P> {
  if (result.kind === 'provider-unavailable') {
    return { kind: 'unavailable', providerName: provider.name };
  }

  const { payload } = result;
  const providerName = payload.meta.source.provider;
  const freshness = evaluateFreshness(payload.meta, new Date(), provider.freshness);
  switch (freshness.kind) {
    case 'fresh':
      return { kind: 'fresh', payload };
    case 'stale-notice':
      return { kind: 'stale-notice', payload, providerName, fetchedAt: freshness.fetchedAt };
    case 'unavailable':
      return { kind: 'unavailable', providerName, payload, fetchedAt: freshness.fetchedAt };
  }
}

/**
 * The date the data of a state last changed, if it carries a payload: `dataDate` when given,
 * otherwise the upstream update date (`meta.source.lastUpdated`).
 */
function stateLastUpdated<P extends ProviderPayload>(
  state: SectionState<P>,
  dataDate?: (payload: P) => string | undefined,
): string | undefined {
  if (!('payload' in state) || !state.payload) {
    return undefined;
  }
  return dataDate ? dataDate(state.payload) : state.payload.meta.source.lastUpdated;
}

/** The latest of several ISO 8601 dates, ignoring absent ones. */
function latestIsoDate(dates: readonly (string | undefined)[]): string | undefined {
  let latest: string | undefined;
  let latestTime = -Infinity;
  for (const date of dates) {
    const time = date === undefined ? NaN : Date.parse(date);
    if (!Number.isNaN(time) && time > latestTime) {
      latest = date;
      latestTime = time;
    }
  }
  return latest;
}

/** True for a state that carries no payload: the page must leave the 24 h cache within minutes. */
function isWithoutPayload<P extends ProviderPayload>(state: ProviderPageState<P>): boolean {
  return state.kind === 'unavailable' && !state.payload;
}

/**
 * Registers a category whose data comes from an external provider. Freshness is
 * evaluated once in `load` (so rendering stays pure) and `Content` is the generic
 * `ProviderBackedContent`: the category content, the same under a stale notice, or an
 * unavailable state. Failures of our own BFF still throw, exactly as in
 * `defineCategoryPage`.
 */
export function defineProviderCategoryPage<P extends ProviderPayload>({
  provider,
  load,
  Content,
}: ProviderCategoryOptions<P>): CategoryPageDefinition {
  return defineCategoryPage<ProviderPageState<P>>({
    load: async () => resolveProviderPageState(await load(), provider),
    Content: ({ data }) => <ProviderBackedContent state={data} Content={Content} />,
    isDegraded: isWithoutPayload,
    lastModified: stateLastUpdated,
  });
}

/** One provider-backed section of a page: its provider and its own read. */
export interface ProviderSectionOptions<P extends ProviderPayload> {
  provider: ProviderCategoryOptions<P>['provider'];
  /** Server-side read through `fetchProviderPayloadFromBff`. Other failures propagate. */
  load: () => Promise<ProviderPayloadResult<P>>;
  /**
   * The date the section's data last changed, for a provider whose `meta.source.lastUpdated` is
   * the retrieval time rather than an upstream update date.
   */
  dataDate?: (payload: P) => string | undefined;
}

/** The payload type of each section, by section key. */
type SectionPayloads = Record<string, ProviderPayload>;

/** What a sectioned page's `Content` receives: the resolved state of every section. */
export type SectionStates<S extends SectionPayloads> = { [K in keyof S]: SectionState<S[K]> };

export interface SectionedProviderCategoryOptions<S extends SectionPayloads> {
  sections: { [K in keyof S]: ProviderSectionOptions<S[K]> };
  /** The page content; it renders each section through `ProviderBackedContent`. */
  Content: ComponentType<{ states: SectionStates<S> }>;
}

/** True for a section that shows no payload: failed, or unavailable without one. */
function isSectionWithoutPayload<P extends ProviderPayload>(state: SectionState<P>): boolean {
  return state.kind === 'failed' || isWithoutPayload(state);
}

/**
 * Registers a category whose page reads several providers, one section each, so an outage
 * affects only its own section. Every section is read concurrently and resolved like
 * `defineProviderCategoryPage` does. A read that fails for another reason (our own BFF) leaves
 * its section `failed`, which renders nothing, and is reported (throttled); only when every read
 * fails does the load throw, so the last good page keeps being served from the cache. The page
 * leaves the 24 h cache when any section is failed or unavailable without a payload.
 */
export function defineSectionedProviderCategoryPage<S extends SectionPayloads>({
  sections,
  Content,
}: SectionedProviderCategoryOptions<S>): CategoryPageDefinition {
  const keys = Object.keys(sections) as (keyof S & string)[];

  return defineCategoryPage<SectionStates<S>>({
    load: async () => {
      const results = await Promise.allSettled(
        keys.map(async (key) => {
          const { provider, load } = sections[key];
          return resolveProviderPageState(await load(), provider);
        }),
      );
      const failures = results.filter((result) => result.status === 'rejected');
      if (results.length > 0 && failures.length === results.length) {
        // Nothing to show: the request fails (reported by onRequestError) and nothing is cached.
        throw failures[0].reason;
      }
      const entries = results.map((result, index) => {
        if (result.status === 'fulfilled') {
          return [keys[index], result.value] as const;
        }
        reportSectionFailure(keys[index], result.reason);
        return [keys[index], { kind: 'failed' } as const] as const;
      });
      return Object.fromEntries(entries) as SectionStates<S>;
    },
    Content: ({ data }) => <Content states={data} />,
    isDegraded: (states) =>
      Object.values<SectionState<ProviderPayload>>(states).some(isSectionWithoutPayload),
    lastModified: (states) =>
      latestIsoDate(keys.map((key) => stateLastUpdated(states[key], sections[key].dataDate))),
  });
}

/** Mirrors `OWID_PUBLISHER.provider` in the API; only used when a `502` carries no `meta`. */
const OWID_PROVIDER_NAME = 'Our World in Data';
/** Mirrors `COPERNICUS_CLIMATE_PULSE_PUBLISHER.provider` in the API. */
const COPERNICUS_CLIMATE_PULSE_PROVIDER_NAME = 'Copernicus Climate Pulse';
/** Mirrors `NOAA_LSA_PUBLISHER.provider` in the API. */
const NOAA_LSA_PROVIDER_NAME = 'NOAA Laboratory for Satellite Altimetry';
/** Mirrors `GBIF_PUBLISHER.provider` in the API. */
const GBIF_PROVIDER_NAME = 'GBIF';
/** Mirrors `WORLD_BANK_PUBLISHER.provider` in the API. */
const WORLD_BANK_PROVIDER_NAME = 'World Bank Open Data';
/** Mirrors `WGMS_PUBLISHER.provider` in the API: the reference glaciers and GlaMBIE. */
const WGMS_PROVIDER_NAME = 'World Glacier Monitoring Service';
/** Mirrors `NSIDC_PUBLISHER.provider` in the API. */
const NSIDC_PROVIDER_NAME = 'National Snow and Ice Data Center';
/** Mirror the publishers of the API's static air quality datasets. */
const AQLI_PROVIDER_NAME = 'Energy Policy Institute at the University of Chicago';
const SATPM_PROVIDER_NAME = 'SatPM, Washington University in St. Louis';
const PM25_SOURCES_PROVIDER_NAME = 'McDuffie et al. 2021, Nature Communications';

/** Annual sources (FAOSTAT, FAO assessment through OWID): silent for about two months. */
const REFORESTATION_FRESHNESS = { silentDays: 60, noticeDays: 400 } as const;

/**
 * Categories with live data. A category absent here renders the "coming soon"
 * placeholder and is pre-rendered at build time; adding an entry is all it takes
 * to move it to on-demand ISR.
 */
export const CATEGORY_PAGES: Partial<Record<EcoCategory, CategoryPageDefinition>> = {
  [ECO_CATEGORIES.WASTE_RECYCLING]: defineCategoryPage({
    load: getWasteRecycling,
    lastModified: (data) => data.meta.source.lastUpdated,
    Content: ({ data }) => (
      <div className="mt-8 w-full flex justify-center">
        <WasteRecyclingContent data={data} />
      </div>
    ),
  }),
  [ECO_CATEGORIES.WATER_FOOTPRINT]: defineCategoryPage({
    load: getWaterFootprint,
    lastModified: ({ meta }) => meta?.source.lastUpdated,
    Content: ({ data }) => (
      <div className="mt-8 w-full flex justify-center">
        <WaterFootprintContent data={data} />
      </div>
    ),
  }),
  [ECO_CATEGORIES.CO2_EMISSIONS]: defineProviderCategoryPage({
    provider: { name: OWID_PROVIDER_NAME },
    load: getCo2Emissions,
    Content: ({ data }) => (
      <div className="mt-8 w-full flex justify-center">
        <Co2EmissionsContent data={data} />
      </div>
    ),
  }),
  [ECO_CATEGORIES.GLOBAL_TEMPERATURE]: defineProviderCategoryPage({
    provider: { name: OWID_PROVIDER_NAME },
    load: getGlobalTemperature,
    Content: ({ data }) => (
      <div className="mt-8 w-full flex justify-center">
        <GlobalTemperatureContent data={data} />
      </div>
    ),
  }),
  [ECO_CATEGORIES.OCEAN_HEALTH]: defineSectionedProviderCategoryPage<OceanHealthPayloads>({
    sections: {
      // Copernicus is about two days behind real time and the section is about the latest day.
      sst: {
        provider: {
          name: COPERNICUS_CLIMATE_PULSE_PROVIDER_NAME,
          freshness: { silentDays: 2, noticeDays: 30 },
        },
        load: getOceanSst,
      },
      anomaly: { provider: { name: OWID_PROVIDER_NAME }, load: getOceanSstAnomaly },
      heat: { provider: { name: OWID_PROVIDER_NAME }, load: getOceanHeatContent },
      // NOAA LSA publishes no update date and the API's is the retrieval time: use the last
      // observation.
      seaLevel: {
        provider: { name: NOAA_LSA_PROVIDER_NAME },
        load: getOceanSeaLevel,
        dataDate: (payload) => payload.data.endDate,
      },
      ph: { provider: { name: OWID_PROVIDER_NAME }, load: getOceanPh },
    },
    Content: ({ states }) => (
      <div className="mt-8 w-full flex justify-center">
        <OceanHealthContent states={states} />
      </div>
    ),
  }),
  // Two live sections and three static datasets, which the API bundles and are always fresh.
  [ECO_CATEGORIES.AIR_QUALITY]: defineSectionedProviderCategoryPage<AirQualityPayloads>({
    sections: {
      pm25: { provider: { name: OWID_PROVIDER_NAME }, load: getPm25 },
      emissions: { provider: { name: OWID_PROVIDER_NAME }, load: getAirEmissions },
      lifeExpectancy: { provider: { name: AQLI_PROVIDER_NAME }, load: getLifeExpectancy },
      exposure: { provider: { name: SATPM_PROVIDER_NAME }, load: getPm25Exposure },
      sources: { provider: { name: PM25_SOURCES_PROVIDER_NAME }, load: getPm25Sources },
    },
    Content: ({ states }) => (
      <div className="mt-8 w-full flex justify-center">
        <AirQualityContent states={states} />
      </div>
    ),
  }),
  // Both sections read Our World in Data; each has its own endpoint, snapshot and state.
  [ECO_CATEGORIES.DEFORESTATION]: defineSectionedProviderCategoryPage<DeforestationPayloads>({
    sections: {
      forestArea: { provider: { name: OWID_PROVIDER_NAME }, load: getForestArea },
      treeCoverLoss: { provider: { name: OWID_PROVIDER_NAME }, load: getTreeCoverLoss },
    },
    Content: ({ states }) => (
      <div className="mt-8 w-full flex justify-center">
        <DeforestationContent states={states} />
      </div>
    ),
  }),
  // Four sections of one provider; each has its own endpoint, snapshot and state.
  [ECO_CATEGORIES.WILDFIRES]: defineSectionedProviderCategoryPage<WildfiresPayloads>({
    sections: {
      burnedArea: { provider: { name: OWID_PROVIDER_NAME }, load: getBurnedArea },
      yearToDate: { provider: { name: OWID_PROVIDER_NAME }, load: getBurnedAreaToDate },
      landCover: { provider: { name: OWID_PROVIDER_NAME }, load: getBurnedLandCover },
      emissions: { provider: { name: OWID_PROVIDER_NAME }, load: getWildfireEmissions },
    },
    Content: ({ states }) => (
      <div className="mt-8 w-full flex justify-center">
        <WildfiresContent states={states} />
      </div>
    ),
  }),
  // Three providers, one section each; the three GBIF blocks of the page share the first.
  [ECO_CATEGORIES.ENDANGERED_SPECIES]:
    defineSectionedProviderCategoryPage<EndangeredSpeciesPayloads>({
      sections: {
        redList: { provider: { name: GBIF_PROVIDER_NAME }, load: getRedList },
        livingPlanetIndex: { provider: { name: OWID_PROVIDER_NAME }, load: getLivingPlanetIndex },
        threatenedByCountry: {
          provider: { name: WORLD_BANK_PROVIDER_NAME },
          load: getThreatenedByCountry,
        },
      },
      Content: ({ states }) => (
        <div className="mt-8 w-full flex justify-center">
          <EndangeredSpeciesContent states={states} />
        </div>
      ),
    }),
  // Two bundled GlaMBIE sections (always fresh) and two live ones: WGMS and NSIDC.
  [ECO_CATEGORIES.GLACIER_MELTING]: defineSectionedProviderCategoryPage<GlacierMeltingPayloads>({
    sections: {
      globalMass: { provider: { name: WGMS_PROVIDER_NAME }, load: getGlacierGlobalMassChange },
      regions: { provider: { name: WGMS_PROVIDER_NAME }, load: getGlacierRegions },
      // The API's update date is the retrieval time: date the section by its last year.
      referenceGlaciers: {
        provider: { name: WGMS_PROVIDER_NAME },
        load: getReferenceGlaciers,
        dataDate: (payload) => `${payload.data.endYear}-12-31`,
      },
      // The daily files lag by about a day and the section is about the latest days.
      seaIce: {
        provider: { name: NSIDC_PROVIDER_NAME, freshness: { silentDays: 2, noticeDays: 30 } },
        load: getSeaIce,
        dataDate: (payload) => payload.data.latestDate,
      },
    },
    Content: ({ states }) => (
      <div className="mt-8 w-full flex justify-center">
        <GlacierMeltingContent states={states} />
      </div>
    ),
  }),
  // Four bundled OECD sections (always fresh) and one live: Cottom et al. through OWID.
  [ECO_CATEGORIES.PLASTIC_POLLUTION]: defineSectionedProviderCategoryPage<PlasticPollutionPayloads>(
    {
      sections: {
        plasticsUse: { provider: { name: OECD_PROVIDER_NAME }, load: getPlasticsUse },
        waste: { provider: { name: OECD_PROVIDER_NAME }, load: getPlasticWaste },
        leakage: { provider: { name: OECD_PROVIDER_NAME }, load: getPlasticLeakage },
        countries: { provider: { name: OWID_PROVIDER_NAME }, load: getPlasticCountries },
        outlook: { provider: { name: OECD_PROVIDER_NAME }, load: getPlasticOutlook },
      },
      Content: ({ states }) => (
        <div className="mt-8 w-full flex justify-center">
          <PlasticPollutionContent states={states} />
        </div>
      ),
    },
  ),
  // Two annual live sections (FAOSTAT and OWID) and two bundled ones, which are always fresh.
  [ECO_CATEGORIES.REFORESTATION]: defineSectionedProviderCategoryPage<ReforestationPayloads>({
    sections: {
      // Annual data: a stale snapshot is normal for months and hidden only after over a year.
      composition: {
        provider: {
          name: FAOSTAT_PROVIDER_NAME,
          freshness: REFORESTATION_FRESHNESS,
        },
        load: getForestComposition,
      },
      expansion: {
        provider: { name: OWID_PROVIDER_NAME, freshness: REFORESTATION_FRESHNESS },
        load: getForestExpansion,
      },
      restoration: { provider: { name: RESTORATION_PROVIDER_NAME }, load: getRestoration },
      mangroves: { provider: { name: MANGROVES_PROVIDER_NAME }, load: getMangroves },
    },
    Content: ({ states }) => (
      <div className="mt-8 w-full flex justify-center">
        <ReforestationContent states={states} />
      </div>
    ),
  }),
  [ECO_CATEGORIES.ENERGY_SOURCES]: defineProviderCategoryPage({
    provider: { name: OWID_PROVIDER_NAME },
    load: getEnergySources,
    Content: ({ data }) => (
      <div className="mt-8 w-full flex justify-center">
        <EnergySourcesContent data={data} />
      </div>
    ),
  }),
};

const DAY_SECONDS = 86_400;

/**
 * The cached read of a category: complete pages reach the HTML with their data, a failure
 * throws and is never stored, and a degraded result is regenerated within minutes.
 */
export async function loadCategoryData(category: EcoCategory): Promise<unknown> {
  'use cache';
  const definition = CATEGORY_PAGES[category];
  if (!definition) {
    return undefined;
  }
  const data = await definition.load();
  const revalidate = definition.isDegraded?.(data) ? DEGRADED_REVALIDATE_SECONDS : DAY_SECONDS;
  cacheLife({ stale: revalidate, revalidate, expire: DAY_SECONDS * 30 });
  return data;
}

/**
 * The date of the data a category page shows, for the sitemap. Reads through the page's own
 * cached loader; any failure (the page reports its own) or unknown date resolves to `undefined`.
 */
export async function getCategoryLastModified(category: EcoCategory): Promise<Date | undefined> {
  const definition = CATEGORY_PAGES[category];
  if (!definition?.lastModified) {
    return undefined;
  }
  try {
    const iso = definition.lastModified(await loadCategoryData(category));
    const date = iso === undefined ? undefined : new Date(iso);
    return date && !Number.isNaN(date.getTime()) ? date : undefined;
  } catch {
    return undefined;
  }
}
