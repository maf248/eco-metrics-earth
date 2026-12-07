/** Types of the mangroves transform, for the Jest suite that imports it from TypeScript. */

export interface MangroveLocation {
  iso: string;
  id: number;
  name: string;
}

export interface MangroveRestorationRecord {
  year: number;
  restorableHectares: number;
  restorablePercent: number;
  potentialScore: number;
}

export interface MangroveEntityRecord {
  code: string;
  iso2: string | null;
  name: string;
  extent: number[];
  gain: (number | null)[];
  loss: (number | null)[];
}

export interface MangrovesDatasetFile {
  version: string;
  retrieved: string;
  startYear: number;
  endYear: number;
  entities: MangroveEntityRecord[];
  restoration: MangroveRestorationRecord | null;
}

export interface MangrovesBuildInput {
  world: { extent: unknown; netChange: unknown; restoration: unknown };
  countries: { iso: string; name: string; extent: unknown; netChange: unknown }[];
  crosswalk: ReadonlyMap<string, string>;
  retrieved: string;
}

export interface MangrovesBuildResult {
  dataset: MangrovesDatasetFile;
  /** Years whose gain and loss were nulled, by entity code. */
  nulledYears: Record<string, number[]>;
}

export const WORLD_EXTENT_RANGE: { min: number; max: number };
export const NET_VS_EXTENT_TOLERANCE_KM2: number;
export const GAIN_LOSS_TOLERANCE_KM2: number;
export const MAX_INCONSISTENT_YEARS: number;
export const COUNTRY_SUM_TOLERANCE: number;

export function parseLocations(body: unknown): MangroveLocation[];
export function parseRestoration(body: unknown): MangroveRestorationRecord | null;
export function buildMangrovesDataset(input: MangrovesBuildInput): MangrovesBuildResult;
