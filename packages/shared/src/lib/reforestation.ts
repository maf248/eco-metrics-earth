import type { CountryEntity, DatasetIdentity } from './country-series';
import type { DataSourceOrigin } from './data-sources';

/*
 * Wire types of the four reforestation endpoints (`GET /api/v1/reforestation/*`).
 *
 * Conventions shared by every payload:
 * - Arrays are year-aligned: index `i` is the year `startYear + i`.
 * - `null` means "no value" (the provider reports none), never zero. A reported zero stays `0`.
 * - Derived values are not carried: the web computes the natural forest expansion
 *   (`expansion - afforestation`), planted shares and growth, and the net mangrove change
 *   (`gain - loss`).
 */

/**
 * Planted and naturally regenerating forest area of one entity (a country or World), from
 * FAOSTAT, year-aligned from `ForestCompositionData.startYear`. A year has either both values or
 * neither, so a stack never shows one layer alone.
 */
export interface ForestCompositionEntity extends CountryEntity {
  /** Planted forest area in hectares (whole numbers). */
  planted: (number | null)[];
  /** Naturally regenerating forest area in hectares (whole numbers). */
  natural: (number | null)[];
}

/** Payload of `GET /api/v1/reforestation/forest-composition`: World first, then countries by name. */
export interface ForestCompositionData {
  /** First year of every entity array (1990). */
  startYear: number;
  /** Latest year with a value. */
  endYear: number;
  /** Always `hectares`. */
  unit: string;
  /** FAOSTAT domain and the date of its latest update. */
  dataset: DatasetIdentity;
  /** FAO, which produced every value served. */
  origin: DataSourceOrigin;
  entities: ForestCompositionEntity[];
}

/**
 * The reporting periods of the FAO Global Forest Resources Assessment 2025 (table 1d), in order.
 * The values are annual averages of a period, not of a year.
 */
export const FOREST_EXPANSION_PERIOD_IDS = [
  '1990-2000',
  '2000-2010',
  '2010-2015',
  '2015-2020',
  '2020-2025',
] as const;

/** One reporting period of the forest expansion payload. */
export type ForestExpansionPeriodId = (typeof FOREST_EXPANSION_PERIOD_IDS)[number];

/** A reporting period with its first and last year. */
export interface ForestExpansionPeriod {
  id: ForestExpansionPeriodId;
  startYear: number;
  endYear: number;
}

/**
 * One reporting country of the FAO assessment. Every array has one item per
 * `ForestExpansionData.periods` entry, in whole hectares per year. `null` means the country did not
 * report that measure in that period; a reported zero stays `0`.
 */
export interface ForestExpansionEntity extends CountryEntity {
  /** Forest expansion: afforestation plus natural expansion. */
  expansion: (number | null)[];
  /** Afforestation: forest established by planting or deliberate seeding. */
  afforestation: (number | null)[];
  /** Deforestation. */
  deforestation: (number | null)[];
}

/**
 * Payload of `GET /api/v1/reforestation/forest-expansion`: FAO FRA 2025 table 1d through Our
 * World in Data. There is no World entity and no aggregate: the provider's World row adds up only
 * the countries that reported in each period, so it is not a global figure.
 */
export interface ForestExpansionData {
  /** Always `hectares per year`. */
  unit: string;
  periods: ForestExpansionPeriod[];
  dataset: DatasetIdentity;
  /** FAO Global Forest Resources Assessment 2025. */
  origin: DataSourceOrigin;
  /** Countries only, by name. */
  entities: ForestExpansionEntity[];
}

/**
 * Mangrove extent, gain and loss of one entity, year-aligned from `MangrovesData.startYear`, in
 * square kilometres with two decimals. A year whose gain and loss do not add up to the published
 * net change has `null` gain and loss, never a corrected value.
 */
export interface MangroveEntity extends CountryEntity {
  extent: (number | null)[];
  gain: (number | null)[];
  loss: (number | null)[];
}

/** The World's restorable mangrove area (Global Mangrove Watch), for one year. */
export interface MangroveRestoration {
  year: number;
  /** Restorable area in hectares. */
  restorableHectares: number;
  /** Restorable area as a percentage of the mangrove area. */
  restorablePercent: number;
  /** Restoration potential score, from 0 to 100. */
  potentialScore: number;
}

/**
 * Payload of `GET /api/v1/reforestation/mangroves`: World first, then every country with data
 * by name.
 */
export interface MangrovesData {
  /** First year of every entity array (1985). */
  startYear: number;
  /** Latest year with a value. */
  endYear: number;
  /** Always `square kilometres`. */
  unit: string;
  dataset: DatasetIdentity;
  /** Global Mangrove Watch. */
  origin: DataSourceOrigin;
  entities: MangroveEntity[];
  /** World only; `null` when the provider gave none. */
  restoration: MangroveRestoration | null;
}

/** A figure cited from a report or paper, as published and never modified. */
export interface CitedFigure {
  origin: DataSourceOrigin;
}

/** One global value of the FAO assessment, in million hectares per year, for a period. */
export interface FraGlobalValue {
  measure: 'expansion' | 'deforestation' | 'netLoss';
  /** Period as the FAO states it (`2015-2025`, `1990-2000`, `1990s`). */
  period: string;
  millionHectaresPerYear: number;
}

/** Global forest expansion, deforestation and net loss of the FAO assessment 2025. */
export interface FraGlobalFigures extends CitedFigure {
  values: FraGlobalValue[];
}

/**
 * Restoration documented and pledged (UNEP, FAO and CBD, 2026). There is no regional, marine or
 * freshwater value: the secondary reports of the primary source disagree or are single.
 */
export interface RestorationPledges extends CitedFigure {
  documentedMillionHectares: number;
  documentedCountries: number;
  pledgedMillionHectares: number;
  /** Share of the pledged area that is documented, from 0 to 1. */
  documentedShare: number;
  largestCountry: { name: string; code: string; millionHectares: number };
  bonnChallenge: { millionHectares: number; year: number };
  /** Publication date of the report, `YYYY-MM-DD`. */
  reportDate: string;
}

/** Natural regeneration potential (Williams et al. 2024). */
export interface RegenerationPotential extends CitedFigure {
  millionHectares: number;
  /** Above-ground carbon sequestration potential, in gigatonnes of carbon, with its range. */
  gigatonnesCarbon: number;
  gigatonnesCarbonRange: [number, number];
  /** Years over which the carbon is sequestered. */
  years: number;
  /** Share of the potential held by the named countries, from 0 to 1. */
  topCountriesShare: number;
  topCountries: string[];
}

/** Forest carbon fluxes (Harris et al. 2021), in gigatonnes of CO2 equivalent per year. */
export interface ForestCarbonFluxes extends CitedFigure {
  grossRemovals: number;
  grossEmissions: number;
  netSink: number;
  startYear: number;
  endYear: number;
  /** Uncertainty of the removals and the net sink, as published (a 49 means plus or minus 49). */
  removalsUncertainty: number;
}

/** Recovery of secondary tropical forest attributes (Poorter et al. 2021). */
export interface ForestRecovery extends CitedFigure {
  /** Share of the old-growth values reached after `years`, in percent, with its range. */
  percent: number;
  percentRange: [number, number];
  years: number;
}

/** Plantations in restoration pledges (Lewis et al. 2019). */
export interface PledgedPlantations extends CitedFigure {
  /** Share of the pledged area set to become commercial plantations, from 0 to 1. */
  plantationShare: number;
  /** Carbon removed by 2100 if the 350 million hectares were natural forest, in gigatonnes. */
  naturalForestGigatonnesCarbon: number;
  /** Carbon removed by 2100 under the pledged mix, in gigatonnes. */
  pledgedMixGigatonnesCarbon: number;
  year: number;
}

/** Global tree count (Crowther et al. 2015). */
export interface TreeCount extends CitedFigure {
  trees: number;
  perPerson: number;
  /** Fall in the number of trees since the start of human civilization, in percent. */
  declinePercent: number;
}

/** Net tree cover change 2000 to 2020 of one country (Potapov et al.), in whole hectares. */
export interface TreeCoverChangeCountry {
  code: string;
  name: string;
  /** Tree cover extent in 2000. */
  extent2000: number;
  gain: number;
  loss: number;
  /** Published net change (negative is a net loss). */
  net: number;
}

/** The Potapov et al. dataset as generated by `scripts/generate-reforestation-data.mjs`. */
export interface TreeCoverChangeData {
  /** Dataset and version the values come from. */
  dataset: DatasetIdentity;
  startYear: number;
  endYear: number;
  unit: string;
  /** Countries by name. */
  countries: TreeCoverChangeCountry[];
  globalGain: number;
  globalLoss: number;
  globalNet: number;
  /**
   * Countries with at least 100,000 ha of tree cover in 2000 and a positive net change from 2000
   * to 2020, computed from the dataset.
   */
  netGainCountries: number;
  origin: DataSourceOrigin;
}

/**
 * Payload of `GET /api/v1/reforestation/restoration`: only bundled data, never stale. It holds
 * every cited figure of the page, so one state serves the key figures, the closing line and the
 * cards of the other sections.
 */
export interface RestorationData {
  fra: FraGlobalFigures;
  pledges: RestorationPledges;
  potential: RegenerationPotential;
  carbon: ForestCarbonFluxes;
  recovery: ForestRecovery;
  plantations: PledgedPlantations;
  trees: TreeCount;
  treeCoverChange: TreeCoverChangeData;
}
