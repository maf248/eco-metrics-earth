import type { CountryEntity } from './country-series';
import type { DataSourceOrigin } from './data-sources';

/** Region id of the World series. Every by-region payload lists it first. */
export const PLASTIC_WORLD_REGION_ID = 'world';

/**
 * The 15 regions of the OECD plastics dataflows (their own codes), in the order the payloads list
 * them after World. Readable names are a developer constant of the API, never read from the data.
 */
export const PLASTIC_REGION_IDS = [
  'CAN',
  'USA',
  'EUOECD',
  'OECDA_O',
  'OECDS',
  'OECDEXEU',
  'EUXOECD',
  'ESXOECD_O',
  'CHN',
  'IND',
  'A8',
  'F98',
  'F_O',
  'O6',
  'S_O',
] as const;

export type PlasticRegionId = (typeof PLASTIC_REGION_IDS)[number];

/** The end-of-life fates of plastic waste, in stacking order (bottom to top). */
export const PLASTIC_FATE_IDS = ['recycled', 'incinerated', 'landfilled', 'mismanaged'] as const;

export type PlasticFateId = (typeof PLASTIC_FATE_IDS)[number];

/** The OECD policy scenarios, in the order they are served and offered. */
export const PLASTIC_SCENARIO_IDS = ['baseline', 'regional-action', 'global-ambition'] as const;

export type PlasticScenarioId = (typeof PLASTIC_SCENARIO_IDS)[number];

/** Publication a bundled plastic pollution dataset comes from. */
export interface PlasticPublication {
  title: string;
  /** The citation the producer asks for, with its DOI. */
  citation: string;
}

/** One application of plastics (packaging, textiles, ...) with its world use per year. */
export interface PlasticApplication {
  /** Stable slug of the application. */
  id: string;
  /** Readable name, a developer constant. */
  name: string;
  /** World use in millions of tonnes per year, year-aligned with `PlasticsUseData.startYear`. */
  values: number[];
}

/**
 * Payload of `GET /api/v1/plastic-pollution/plastics-use`: OECD world plastics use, year-aligned
 * (index `i` is the year `startYear + i`), in millions of tonnes (Mt). The OECD publishes the
 * breakdown by application and by primary or secondary plastic for the world only, so no regional
 * use is carried. Shares are not carried: the web derives them.
 */
export interface PlasticsUseData {
  /** First year (1990). */
  startYear: number;
  /** Last year (2019). */
  endYear: number;
  /** Always `Mt`. */
  unit: string;
  dataset: PlasticPublication;
  world: {
    /** Total plastics use. */
    use: number[];
    /** Plastics made from new (virgin) material. */
    primary: number[];
    /** Plastics made from recycled material. */
    secondary: number[];
  };
  /** The 13 applications; the total is `world.use`, not an application. */
  applications: PlasticApplication[];
  origin: DataSourceOrigin;
}

/**
 * One region of the waste payload. Series are year-aligned from `PlasticWasteData.startYear`, in
 * millions of tonnes. The total is not carried: it is the sum of the four fates.
 */
export interface PlasticWasteRegion {
  /** `PLASTIC_WORLD_REGION_ID` or one of `PLASTIC_REGION_IDS`. */
  id: string;
  /** Readable name, a developer constant. */
  name: string;
  recycled: number[];
  incinerated: number[];
  landfilled: number[];
  /** The OECD's mismanaged waste plus its littered waste. */
  mismanaged: number[];
}

/**
 * Payload of `GET /api/v1/plastic-pollution/waste`: plastic waste by end-of-life fate for World
 * (the sum of the 15 regions, computed) and then the 15 regions.
 */
export interface PlasticWasteData {
  /** First year (2000). */
  startYear: number;
  /** Last year (2019). */
  endYear: number;
  /** Always `Mt`. */
  unit: string;
  dataset: PlasticPublication;
  regions: PlasticWasteRegion[];
  origin: DataSourceOrigin;
}

/** One region of the leakage payload; series are year-aligned from `PlasticLeakageData.startYear`. */
export interface PlasticLeakageRegion {
  /** `PLASTIC_WORLD_REGION_ID` or one of `PLASTIC_REGION_IDS`. */
  id: string;
  /** Readable name, a developer constant. */
  name: string;
  /** Plastic leaked to rivers, lakes and the ocean each year (Mt). */
  toWater: number[];
  /** Plastic that reached the ocean each year (Mt). */
  toOcean: number[];
  /** Plastic accumulated in rivers and lakes (Mt). */
  riversStock: number[];
  /** Plastic accumulated in the ocean (Mt). */
  oceanStock: number[];
}

/** Macroplastic and microplastic leakage to the environment of one region in one year (Mt). */
export interface PlasticEnvironmentRegion {
  /** `PLASTIC_WORLD_REGION_ID` or one of `PLASTIC_REGION_IDS`. */
  id: string;
  /** Larger pieces leaked from mismanaged and littered waste (macroplastics). */
  macro: number;
  /** Microplastics (tyres, textiles, pellets, paints and others): not waste. */
  micro: number;
}

/**
 * Great Pacific Garbage Patch figures of Lebreton et al. 2018, as published (cited, not
 * generated). Shares are fractions from 0 to 1.
 */
export interface PlasticGarbagePatch {
  /** Lower-bound mass in tonnes (79,000). */
  massTonnes: number;
  /** Range of the mass in tonnes: [lower, upper]. */
  rangeTonnes: [number, number];
  areaKm2: number;
  /** Lower bound of the share of the mass made of fishing nets. */
  fishingNetShare: number;
  /** Microplastics as a share of the pieces. */
  microplasticPieceShare: number;
  /** Microplastics as a share of the mass. */
  microplasticMassShare: number;
  /** First and last year of the surveys. */
  years: [number, number];
  origin: DataSourceOrigin;
}

/** Floating (buoyant) plastic in the ocean of Kaandorp et al. 2023, as published. */
export interface PlasticFloatingEstimate {
  massTonnes: number;
  year: number;
  origin: DataSourceOrigin;
}

/**
 * Payload of `GET /api/v1/plastic-pollution/leakage`: aquatic leakage and stocks per year for
 * World (the sum of the 15 regions) and the 15 regions, the 2019 macro and micro leakage to the
 * environment and two cited figures. The OECD's historical "mismanaged and littered waste"
 * leakage series is not carried: it is a narrower measure than `macro + micro`.
 */
export interface PlasticLeakageData {
  /** First year of the aquatic series (2000). */
  startYear: number;
  /** Last year of the aquatic series (2019). */
  endYear: number;
  /** Always `Mt`. */
  unit: string;
  dataset: PlasticPublication;
  regions: PlasticLeakageRegion[];
  environment: { year: number; regions: PlasticEnvironmentRegion[] };
  garbagePatch: PlasticGarbagePatch;
  floatingPlastic: PlasticFloatingEstimate;
  origin: DataSourceOrigin;
}

/**
 * One entity of the countries payload: World or a country, with its code, flag code and name like
 * every country payload. Every value is a number or `null` (no value, never zero).
 */
export interface PlasticCountryEntity extends CountryEntity {
  /** Total plastic pollution in tonnes. */
  total: number | null;
  /** Plastic pollution in kilograms per person. */
  perCapita: number | null;
  /** Plastic waste generated in kilograms per person. */
  wastePerCapita: number | null;
}

/**
 * Payload of `GET /api/v1/plastic-pollution/countries`: the Cottom et al. 2024 estimate for 2020
 * through Our World in Data, for World first and every allowlisted country. It counts plastic
 * burned in the open, which the OECD leakage figure does not. Ranks and classes are not carried.
 */
export interface PlasticCountriesData {
  /** Year of every value (2020). */
  year: number;
  /** Unit of `total` (`t`). */
  unit: string;
  /** Unit of `perCapita` and `wastePerCapita` (`kg`). */
  perCapitaUnit: string;
  dataset: { name: string; version: string };
  origin: DataSourceOrigin;
  /** Share of the global total burned in the open, from 0 to 1 (cited, 0.57). */
  openBurningShare: number;
  entities: PlasticCountryEntity[];
}

/**
 * One scenario of the outlook, world only, year-aligned from `PlasticOutlookData.startYear`, in
 * millions of tonnes.
 */
export interface PlasticScenario {
  id: PlasticScenarioId;
  /** Readable name, a developer constant. */
  name: string;
  waste: number[];
  /** Leakage to the environment: macroplastics plus microplastics. */
  leakage: number[];
  leakageMacro: number[];
  leakageMicro: number[];
  /** Plastic accumulated in the ocean. */
  oceanStock: number[];
  /** Total plastics use. */
  use: number[];
}

/**
 * Payload of `GET /api/v1/plastic-pollution/outlook`: the OECD projections 2019 to 2060 of three
 * scenarios, in the order of `PLASTIC_SCENARIO_IDS`. Regional projections exist for the Baseline
 * only and are not carried.
 */
export interface PlasticOutlookData {
  /** First year (2019). */
  startYear: number;
  /** Last year (2060). */
  endYear: number;
  /** Always `Mt`. */
  unit: string;
  dataset: PlasticPublication;
  scenarios: PlasticScenario[];
  origin: DataSourceOrigin;
}
