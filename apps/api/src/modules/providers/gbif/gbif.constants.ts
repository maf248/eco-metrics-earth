import type { DataSourceOrigin, IucnCategoryCode, SpeciesGroupId } from '@eco-metrics/shared';

/** GBIF datasetKey of the checklist "The IUCN Red List of Threatened Species". */
export const GBIF_DATASET_KEY = '19491596-35ae-4a91-9a98-85cf505f1bd3';

/** DOI of the checklist, without a resolver prefix. */
const GBIF_DATASET_DOI = '10.15468/0qnb58';

/** Page of the checklist on GBIF. */
export const GBIF_DATASET_URL = `https://www.gbif.org/dataset/${GBIF_DATASET_KEY}`;

/**
 * The only license the checklist may carry. Any other value is refused: the data is
 * published under it of the section, which then serves its last stored snapshot instead of publishing
 * counts under a license nobody reviewed.
 */
export const GBIF_EXPECTED_LICENSE = 'http://creativecommons.org/licenses/by/4.0/legalcode';

/** Requests in flight at the same time against GBIF. */
export const GBIF_CONCURRENCY = 3;

/**
 * One taxonomic group: the checklist taxon keys (`highertaxonKey`, several are ORed) it is
 * counted from. The keys were verified against the live checklist (procedure in
 * `docs/data-sources/endangered-species.md`). Species rank only, never subspecies.
 */
export interface GbifGroup {
  id: SpeciesGroupId;
  taxonKeys: readonly number[];
}

/** The eight groups in their fixed order. */
export const GBIF_GROUPS: readonly GbifGroup[] = [
  { id: 'mammals', taxonKeys: [342421406] },
  { id: 'birds', taxonKeys: [342421683] },
  { id: 'amphibians', taxonKeys: [342414348] },
  { id: 'reptiles', taxonKeys: [342414319] },
  // Ray-finned, cartilaginous and lobe-finned fishes, hagfishes and lampreys.
  { id: 'fishes', taxonKeys: [342414438, 342421497, 342414232, 342414159, 342422531] },
  { id: 'insects', taxonKeys: [342427201] },
  { id: 'plants', taxonKeys: [342431004] },
  { id: 'fungi', taxonKeys: [342429468] },
];

/** The facet names of the `THREAT` facet and the Red List code each one stands for. */
export const GBIF_STATUS_CODES: Readonly<Record<string, IucnCategoryCode>> = {
  LEAST_CONCERN: 'LC',
  NEAR_THREATENED: 'NT',
  VULNERABLE: 'VU',
  ENDANGERED: 'EN',
  CRITICALLY_ENDANGERED: 'CR',
  EXTINCT_IN_THE_WILD: 'EW',
  EXTINCT: 'EX',
  DATA_DEFICIENT: 'DD',
};

/**
 * Producer of the Red List counts, published by the IUCN itself on GBIF under CC BY 4.0.
 * The notice cites the dataset and its DOI; the disclaimer states that the counts and
 * percentages are computed by this site (CC BY asks to indicate changes) and that the IUCN
 * does not endorse it.
 */
export const IUCN_RED_LIST_ORIGIN: DataSourceOrigin = {
  producer: 'International Union for Conservation of Nature (IUCN)',
  title: 'The IUCN Red List of Threatened Species',
  url: `https://doi.org/${GBIF_DATASET_DOI}`,
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  notice:
    'IUCN (2026). The IUCN Red List of Threatened Species. Checklist dataset ' +
    `https://doi.org/${GBIF_DATASET_DOI}, accessed via GBIF.org.`,
  disclaimer:
    'The counts and percentages shown are computed by eco-metrics earth from the IUCN Red List ' +
    'checklist. The IUCN does not endorse this site.',
};
