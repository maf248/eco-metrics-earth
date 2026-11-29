import type { DataSourceOrigin } from './data-sources';

/**
 * The IUCN Red List categories in their fixed order, from the least to the most
 * severe, with data deficient last. This is the one definition of the codes and
 * of their order: the API builder, the web helpers and the chart palette all
 * derive from it.
 *
 * `LC` least concern, `NT` near threatened, `VU` vulnerable, `EN` endangered,
 * `CR` critically endangered, `EW` extinct in the wild, `EX` extinct, `DD`
 * data deficient.
 */
export const IUCN_CATEGORY_CODES = ['LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'DD'] as const;

/** One IUCN Red List category code. */
export type IucnCategoryCode = (typeof IUCN_CATEGORY_CODES)[number];

/**
 * Number of assessed species per Red List category. Always a whole number:
 * a category with no species is `0`, never `null`. There is no total field:
 * the number of species assessed is the sum of the eight counts.
 */
export type IucnCategoryCounts = Record<IucnCategoryCode, number>;

/**
 * The taxonomic groups of the red list payload, in their fixed order. A group
 * keeps its position whatever the data.
 */
export const SPECIES_GROUP_IDS = [
  'mammals',
  'birds',
  'amphibians',
  'reptiles',
  'fishes',
  'insects',
  'plants',
  'fungi',
] as const;

/** One taxonomic group of the red list payload. */
export type SpeciesGroupId = (typeof SPECIES_GROUP_IDS)[number];

/** Assessed species of one taxonomic group, counted at species rank only. */
export interface RedListGroup {
  id: SpeciesGroupId;
  /** Display name served by the API (`Mammals`, `Birds`, ...). */
  name: string;
  counts: IucnCategoryCounts;
}

/**
 * Payload of `GET /api/v1/endangered-species/red-list`: the IUCN Red List
 * species counts per category, overall and per taxonomic group, read from the
 * checklist the IUCN publishes on GBIF.
 *
 * The payload carries counts only. No total and no percentage is served: the
 * number of species assessed is the sum of `counts`, and any share (such as the
 * percentage of threatened species) is derived by the consumer.
 */
export interface RedListData {
  /** The GBIF checklist dataset the counts come from. */
  dataset: {
    title: string;
    /** DOI of the dataset without a resolver prefix (`10.15468/0qnb58`). */
    doi: string;
    /** Page of the dataset on GBIF. */
    url: string;
    /** ISO 8601 date (`YYYY-MM-DD`) of the release of the dataset. */
    publishedAt: string;
  };
  /** Overall counts of every species assessed. */
  counts: IucnCategoryCounts;
  /** The eight groups in the order of {@link SPECIES_GROUP_IDS}. */
  groups: RedListGroup[];
  /** The International Union for Conservation of Nature, which produced the data. */
  origin: DataSourceOrigin;
}

/**
 * Living Planet Index of one region, year-aligned: index `i` of every array is
 * the year `LivingPlanetIndexData.startYear + i`. Values are the index
 * (`1` in the base year), rounded to 4 decimals; `null` means no value for that
 * year.
 */
export interface LivingPlanetIndexRegion {
  /** Stable slug of the region (`world`, `africa`, `asia-and-pacific`, ...). */
  code: string;
  name: string;
  /** Central estimate of the index. */
  central: (number | null)[];
  /** Lower bound of the confidence interval of `central`. */
  lower: (number | null)[];
  /** Upper bound of the confidence interval of `central`. */
  upper: (number | null)[];
}

/**
 * Payload of `GET /api/v1/endangered-species/living-planet-index`: the average
 * change in the relative abundance of monitored vertebrate populations, for the
 * World and five regions. It is not a count of species or individuals.
 */
export interface LivingPlanetIndexData {
  /** First year of every region array. */
  startYear: number;
  /** Latest year of every region array. */
  endYear: number;
  /** Year in which the index equals 1 for the World (1970). */
  baseYear: number;
  /** Display unit of the index. */
  unit: string;
  /** The World first, then the regions in a fixed order. */
  regions: LivingPlanetIndexRegion[];
  /** World Wildlife Fund and Zoological Society of London, which produced the index. */
  origin: DataSourceOrigin;
}

/**
 * The groups of the threatened species by country payload, in their fixed
 * order. These are the four groups the World Bank reports per country.
 */
export const THREATENED_GROUP_IDS = ['mammals', 'birds', 'fish', 'plants'] as const;

/** One group of the threatened species by country payload. */
export type ThreatenedGroupId = (typeof THREATENED_GROUP_IDS)[number];

/**
 * Threatened species of one country: the number of species classed as
 * critically endangered, endangered or vulnerable per group, as reported.
 * `null` means the provider reports no value for that group (never zero).
 * There is no total: the consumer sums the groups when a country has all four.
 */
export type ThreatenedCountry = {
  /**
   * ISO 3166-1 alpha-3 (e.g. `ARG`), or the OWID code `OWID_KOS` for Kosovo, so
   * it matches the map geometry key.
   */
  code: string;
  name: string;
} & Record<ThreatenedGroupId, number | null>;

/**
 * Payload of `GET /api/v1/endangered-species/threatened-by-country`: reported
 * threatened species counts of the countries for one year. Countries only
 * (regions and income groups are dropped), sorted by name, with no total and no
 * percentage.
 */
export interface ThreatenedByCountryData {
  /** The single year of the data (2022). */
  year: number;
  countries: ThreatenedCountry[];
  /** The producers of the data: IUCN with UNEP-WCMC (mammals, birds, plants) and FishBase (fish). */
  origins: DataSourceOrigin[];
}
