import type { DataSourceOrigin, ThreatenedGroupId } from '@eco-metrics/shared';

/**
 * The year of the data. Countries have values for 2018 and 2022 only, so there is nothing to
 * select: the year is a developer constant and every row is checked against it.
 */
export const THREATENED_SPECIES_YEAR = 2022;

/** One World Bank indicator per group: threatened species = critically endangered, endangered, vulnerable. */
export const WORLD_BANK_INDICATORS: readonly { id: string; group: ThreatenedGroupId }[] = [
  { id: 'EN.MAM.THRD.NO', group: 'mammals' },
  { id: 'EN.BIR.THRD.NO', group: 'birds' },
  { id: 'EN.FSH.THRD.NO', group: 'fish' },
  { id: 'EN.HPT.THRD.NO', group: 'plants' },
];

/** `page=1` holds every row: about 266 countries and aggregates per indicator and year. */
export const WORLD_BANK_PER_PAGE = 500;

/**
 * Entity code of Kosovo in the map geometry. The World Bank uses `XKX` (the ISO 3166 user-assigned
 * code), which is not in the shared ISO crosswalk.
 */
export const WORLD_BANK_KOSOVO_CODE = 'XKX';

const WORLD_BANK_LICENSE = {
  name: 'CC BY 4.0',
  url: 'https://datacatalog.worldbank.org/public-licenses#cc-by',
} as const;

const WORLD_BANK_DISCLAIMER =
  'Totals and map classes are computed by eco-metrics earth. The source does not endorse this site.';

/**
 * Producer of the mammal, bird and higher plant counts. The World Bank republishes the series
 * under its own license (CC BY 4.0) with this source named in the indicator metadata.
 */
export const IUCN_UNEP_WCMC_ORIGIN: DataSourceOrigin = {
  producer: 'International Union for Conservation of Nature (IUCN) and UNEP-WCMC',
  title: 'The IUCN Red List of Threatened Species',
  url: 'https://www.iucnredlist.org',
  license: WORLD_BANK_LICENSE,
  notice:
    'Threatened mammal, bird and higher plant species: IUCN, The IUCN Red List of Threatened ' +
    'Species, compiled by UNEP-WCMC; republished by the World Bank.',
  disclaimer: WORLD_BANK_DISCLAIMER,
};

/** Producer of the fish counts. */
export const FISHBASE_ORIGIN: DataSourceOrigin = {
  producer: 'FishBase',
  title: 'FishBase',
  url: 'https://www.fishbase.org',
  license: WORLD_BANK_LICENSE,
  notice: 'Threatened fish species: FishBase (2008); republished by the World Bank.',
  disclaimer: WORLD_BANK_DISCLAIMER,
};

/** Both origins, in the order they are credited. */
export const THREATENED_SPECIES_ORIGINS: readonly DataSourceOrigin[] = [
  IUCN_UNEP_WCMC_ORIGIN,
  FISHBASE_ORIGIN,
];
