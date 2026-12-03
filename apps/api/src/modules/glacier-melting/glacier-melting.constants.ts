import {
  type DataSourcePublisher,
  ECO_CATEGORIES,
  type EcoCategory,
  type GlacierPublication,
} from '@eco-metrics/shared';

import { WGMS_PUBLISHER } from '../../common/publishers/publishers';

export const GLACIER_MELTING_CATEGORY: EcoCategory = ECO_CATEGORIES.GLACIER_MELTING;

/** One snapshot per live section: a provider outage only affects its own section. */
export const GLACIER_MELTING_SNAPSHOT_KEYS = {
  referenceGlaciers: 'glacier-melting-reference-glaciers',
  seaIce: 'glacier-melting-sea-ice',
} as const;

/** The GlaMBIE dataset: catalog id, bundled file, publisher and the publication it comes from. */
export const GLAMBIE_DATASET = {
  id: 'glacier-melting-glambie',
  file: 'glacier-melting-glambie.json',
  name: 'Glacier mass change by region (GlaMBIE)',
  /** The dataset DOI is the page `meta.source` links to. */
  publisher: {
    ...WGMS_PUBLISHER,
    sourceUrl: 'https://doi.org/10.5904/wgms-glambie-2024-07',
  } satisfies DataSourcePublisher,
  publication: {
    title: 'Glacier Mass Balance Intercomparison Exercise (GlaMBIE) Dataset 1.0.0',
    citation:
      'The GlaMBIE Team (2024): Glacier Mass Balance Intercomparison Exercise (GlaMBIE) Dataset ' +
      '1.0.0. World Glacier Monitoring Service (WGMS), Zurich, Switzerland. ' +
      'https://doi.org/10.5904/wgms-glambie-2024-07. Related publication: The GlaMBIE Team ' +
      '(2025): Community estimate of global glacier mass changes from 2000 to 2023. Nature. ' +
      'https://doi.org/10.1038/s41586-024-08545-z',
  } satisfies GlacierPublication,
  publishedYear: 2024,
} as const;

/**
 * The 19 GlaMBIE regions by number. Names are ours, never read from the file; regions 5 and 19 are
 * the glaciers around the Greenland and Antarctic ice sheets, not the ice sheets.
 */
export const GLAMBIE_REGION_NAMES: readonly string[] = [
  'Alaska',
  'Western Canada and USA',
  'Arctic Canada North',
  'Arctic Canada South',
  'Greenland periphery',
  'Iceland',
  'Svalbard',
  'Scandinavia',
  'Russian Arctic',
  'North Asia',
  'Central Europe',
  'Caucasus and Middle East',
  'Central Asia',
  'South Asia West',
  'South Asia East',
  'Low latitudes',
  'Southern Andes',
  'New Zealand',
  'Antarctic and subantarctic',
];

/** Sea ice extent in million square kilometres, at the source's three decimals. */
export const SEA_ICE_UNIT = 'million km²';
export const SEA_ICE_DECIMALS = 3;
/** Day-of-year slots of every year: the index is the day of the year in a leap year. */
export const SEA_ICE_SLOTS = 366;
/** Number of most recent days listed in the data table. */
export const SEA_ICE_RECENT_DAYS = 90;
/** A September mean needs this many daily values (the every-other-day years have 15). */
export const SEA_ICE_SEPTEMBER_MIN_VALUES = 14;
