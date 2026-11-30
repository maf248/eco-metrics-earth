import {
  type DataSourceOrigin,
  ECO_CATEGORIES,
  type EcoCategory,
  type SpeciesGroupId,
} from '@eco-metrics/shared';

import { OWID_PUBLISHER } from '../../common/publishers/publishers';

export const ENDANGERED_SPECIES_CATEGORY: EcoCategory = ECO_CATEGORIES.ENDANGERED_SPECIES;

/** Snapshot keys: one per endpoint, so a provider outage only serves its own section's data. */
export const ENDANGERED_SPECIES_SNAPSHOT_KEYS = {
  redList: 'endangered-species-red-list',
  livingPlanetIndex: 'endangered-species-living-planet-index',
  threatenedByCountry: 'endangered-species-threatened-by-country',
} as const;

/** Display names of the eight groups, served by the API so the web never hardcodes them. */
export const SPECIES_GROUP_NAMES: Readonly<Record<SpeciesGroupId, string>> = {
  mammals: 'Mammals',
  birds: 'Birds',
  amphibians: 'Amphibians',
  reptiles: 'Reptiles',
  fishes: 'Fishes',
  insects: 'Insects',
  plants: 'Plants',
  fungi: 'Fungi',
};

/**
 * The Living Planet Index chart, requested on its chart tab by entity name: three of its
 * regions have no OWID code. Columns are the OWID short names.
 */
export const LIVING_PLANET_INDEX_CHART = {
  slug: 'global-living-planet-index',
  tab: 'chart',
  columns: { central: 'lpi_final', upper: 'ci_high', lower: 'ci_low' },
  /** Indicator of the central estimate: its metadata carries the provider's timestamp. */
  metadataIndicatorId: 1324884,
} as const;

/** The six regions served, World first, with the entity name the chart spells and a stable slug. */
export const LIVING_PLANET_INDEX_REGIONS = [
  { code: 'world', name: 'World' },
  { code: 'africa', name: 'Africa' },
  { code: 'asia-and-pacific', name: 'Asia and Pacific' },
  { code: 'europe-and-central-asia', name: 'Europe and Central Asia' },
  { code: 'latin-america-and-the-caribbean', name: 'Latin America and the Caribbean' },
  { code: 'north-america', name: 'North America' },
] as const;

/** The year in which the World index equals 1. */
export const LIVING_PLANET_INDEX_BASE_YEAR = 1970;
export const LIVING_PLANET_INDEX_UNIT = 'Index (1970 = 1)';
export const LIVING_PLANET_INDEX_DECIMALS = 4;

/**
 * Producer of the Living Planet Index. The WWF and ZSL data policy allows its published trends
 * under CC BY-SA 4.0 (OWID's metadata says CC BY 4.0). "Living Planet Index" is a WWF trademark,
 * so the disclaimer says its use implies no endorsement.
 */
export const LIVING_PLANET_INDEX_ORIGIN: DataSourceOrigin = {
  producer: 'World Wildlife Fund and Zoological Society of London',
  title: 'Living Planet Index',
  url: 'https://www.livingplanetindex.org/latest_results',
  license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  notice: `Living Planet Index data: WWF and ZSL, via ${OWID_PUBLISHER.provider}.`,
  citation: 'WWF (2026) Living Planet Report 2026 - The Science of Hope. WWF, Gland, Switzerland.',
  disclaimer:
    '"Living Planet Index" is a trademark of WWF. Its use here does not imply endorsement by ' +
    'WWF or ZSL. Percentage changes are computed by eco-metrics earth.',
};
