import {
  type BurnedLandCoverId,
  type DataSourceOrigin,
  ECO_CATEGORIES,
  type EcoCategory,
} from '@eco-metrics/shared';

export const WILDFIRES_CATEGORY: EcoCategory = ECO_CATEGORIES.WILDFIRES;

/** Snapshot keys: one per endpoint, so one section failing never serves another's data. */
export const BURNED_AREA_SNAPSHOT_KEY = 'wildfires-burned-area';
export const YEAR_TO_DATE_SNAPSHOT_KEY = 'wildfires-year-to-date';
export const LAND_COVER_SNAPSHOT_KEY = 'wildfires-land-cover';
export const EMISSIONS_SNAPSHOT_KEY = 'wildfires-emissions';

/** Every chart is requested on its chart tab, where OWID applies `country` and `time`. */
export const WILDFIRES_CHART_TAB = 'chart';

/**
 * No indicator id is pinned here: every OWID update of these datasets publishes new ids, so the
 * services resolve the current one from each chart (`getGrapherIndicatorIds`).
 */
export const BURNED_AREA_CHART = {
  slug: 'annual-area-burnt-by-wildfires',
  column: 'area_ha',
} as const;

export const BURNED_SHARE_CHART = {
  slug: 'share-of-the-total-land-area-burnt-by-wildfires-each-year',
  column: 'share_area_ha',
} as const;

/** One column per year (`_2026_area_ha_cumulative`); the `year` of a row is its week. */
export const YEAR_TO_DATE_CHART = {
  slug: 'cumulative-area-burnt-by-wildfires-by-week',
  columnPattern: /^_(\d{4})_area_ha_cumulative$/,
} as const;

export const LAND_COVER_CHART = {
  slug: 'annual-burned-area-by-landcover',
  columns: {
    savannas: 'savannas',
    shrublandsGrasslands: 'shrublands_grasslands',
    forests: 'forest',
    croplands: 'croplands',
    other: 'other',
  } satisfies Record<BurnedLandCoverId, string>,
} as const;

export const EMISSIONS_CHART = {
  slug: 'annual-carbon-dioxide-emissions',
  column: 'co2',
} as const;

/** First year of each series; the burned area combines two satellite sensors, available from 2012. */
export const BURNED_AREA_START_YEAR = 2012;
export const LAND_COVER_START_YEAR = 2002;
export const EMISSIONS_START_YEAR = 2003;

/** Hectares and tonnes are whole numbers; the share is a percentage with two decimals. */
export const WHOLE_DECIMALS = 0;
export const SHARE_DECIMALS = 2;

/** What the provider's indicator metadata must state as unit. */
export const HECTARES_UNIT = 'hectares';
export const SHARE_METADATA_UNIT = '%';
export const TONNES_UNIT = 'tonnes';

export const BURNED_AREA_UNITS = { area: HECTARES_UNIT, share: '% of land area' } as const;

/** A World series shorter than this means the chart did not answer with its whole range. */
export const MIN_WORLD_YEARS = 2;

/**
 * Producer of every wildfire value. The license is the one GWIS states for its content ("CC BY
 * 4.0 ... provided appropriate credit is given and changes are indicated"), which OWID records
 * for these series.
 */
const GWIS_CREDIT = {
  producer: 'Global Wildfire Information System (GWIS)',
  license: {
    name: 'CC BY 4.0',
    url: 'https://gwis.jrc.ec.europa.eu/about-gwis/data-license',
  },
  notice: '© European Union, Global Wildfire Information System (GWIS). Licence: CC BY 4.0.',
  citation:
    'Global Wildfire Information System (GWIS), Joint Research Centre of the European ' +
    'Commission. https://gwis.jrc.ec.europa.eu/.',
} satisfies Partial<DataSourceOrigin>;

/** The area burned by year and by week, and the CO2. */
export const GWIS_TRENDS_ORIGIN: DataSourceOrigin = {
  ...GWIS_CREDIT,
  title: 'Seasonal wildfire trends',
  url: 'https://gwis.jrc.ec.europa.eu/apps/gwis.statistics/seasonaltrend',
};

/** The area burned by type of land, a different satellite measurement. */
export const GWIS_LAND_COVER_ORIGIN: DataSourceOrigin = {
  ...GWIS_CREDIT,
  title: 'Global Yearly Burned Area by Land Cover Type',
  url: 'https://gwis.jrc.ec.europa.eu/apps/country.profile/downloads',
};
