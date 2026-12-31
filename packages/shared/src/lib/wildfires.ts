import type { CountryEntity, DatasetIdentity } from './country-series';
import type { DataSourceOrigin } from './data-sources';

/** Weeks of the cumulative series: index `i` of every weekly array is week `i + 1` of the year. */
export const WILDFIRE_WEEKS = 52;

/**
 * Types of land that burn, in display order. This is the one definition of the types and of
 * their order: the API builder and the web helpers derive from it.
 */
export const BURNED_LAND_COVER_IDS = [
  'savannas',
  'shrublandsGrasslands',
  'forests',
  'croplands',
  'other',
] as const;

/** One type of burned land. `other` gathers wetlands, urban areas, bare ground and similar. */
export type BurnedLandCoverId = (typeof BURNED_LAND_COVER_IDS)[number];

/**
 * Area burned in one entity, year-aligned: index `i` of every array is the year
 * `BurnedAreaData.startYear + i`. `null` means no value (never zero).
 */
export interface BurnedAreaEntity extends CountryEntity {
  /** Hectares burned in the year (whole numbers). Land that burns twice counts twice. */
  area: (number | null)[];
  /** Area burned as a percentage of the land area, rounded to 2 decimals. */
  share: (number | null)[];
}

/** Payload of `GET /api/v1/wildfires/burned-area`: every country plus World. */
export interface BurnedAreaData {
  /** First year of every entity array (2012). */
  startYear: number;
  /** Last complete year: a year still in progress is never part of this payload. */
  endYear: number;
  /** Display units of the two measures (`hectares`, `% of land area`). */
  units: { area: string; share: string };
  /** Dataset the values come from, taken from the area indicator's metadata. */
  dataset: DatasetIdentity;
  /** Producer of the burned area (Global Wildfire Information System). */
  origin: DataSourceOrigin;
  /** Producer of the land area the share is computed over (FAO). */
  landAreaOrigin: DataSourceOrigin;
  /** World first, then countries ordered by name. */
  entities: BurnedAreaEntity[];
}

/**
 * Cumulative hectares burned in one entity from the start of the year to each week
 * (`WILDFIRE_WEEKS` items). `null` means no value for that week (never zero).
 */
export interface BurnedAreaToDateEntity extends CountryEntity {
  /** The latest year, `null` after its last week with data. */
  current: (number | null)[];
  /** The year before the latest one. */
  previous: (number | null)[];
  /** Lowest value of the years before the latest one, week by week. */
  low: (number | null)[];
  /** Highest value of the years before the latest one, week by week. */
  high: (number | null)[];
}

/** Payload of `GET /api/v1/wildfires/year-to-date`: every country plus World. */
export interface BurnedAreaToDateData {
  /** The latest year with data, usually still in progress. */
  year: number;
  /** The year before; also the last year of the `low` and `high` range. */
  previousYear: number;
  /** First year of the `low` and `high` range (2012). */
  firstYear: number;
  /** Last week of `year` with a World value (1 to 52). */
  lastWeek: number;
  /** Unit of every value (`hectares`). */
  unit: string;
  dataset: DatasetIdentity;
  origin: DataSourceOrigin;
  /** World first, then countries ordered by name. */
  entities: BurnedAreaToDateEntity[];
}

/**
 * Payload of `GET /api/v1/wildfires/land-cover`: hectares burned in the world by type of land.
 * It comes from another satellite product than the other wildfire payloads, so its totals are
 * not comparable with theirs.
 */
export interface BurnedLandCoverData {
  /** First year of every array (2002). */
  startYear: number;
  endYear: number;
  /** Unit of every value (`hectares`). */
  unit: string;
  dataset: DatasetIdentity;
  origin: DataSourceOrigin;
  /** World values by type of land, year-aligned from `startYear`; `null` means no value. */
  world: Record<BurnedLandCoverId, (number | null)[]>;
}

/** Tonnes of CO2 released by fires in one entity, year-aligned; `null` means no value. */
export interface WildfireEmissionsEntity extends CountryEntity {
  co2: (number | null)[];
}

/** Payload of `GET /api/v1/wildfires/emissions`: every country plus World. */
export interface WildfireEmissionsData {
  /** First year of every entity array (2003). */
  startYear: number;
  /** Last complete year: a year still in progress is never part of this payload. */
  endYear: number;
  /** Unit of the values (`tonnes`). */
  unit: string;
  dataset: DatasetIdentity;
  origin: DataSourceOrigin;
  /** World first, then countries ordered by name. */
  entities: WildfireEmissionsEntity[];
}
