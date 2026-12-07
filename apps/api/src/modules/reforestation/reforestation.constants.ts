import {
  ECO_CATEGORIES,
  type DataSourceLicense,
  type DataSourceOrigin,
  type EcoCategory,
  FOREST_EXPANSION_PERIOD_IDS,
  type ForestExpansionPeriod,
  type ForestExpansionPeriodId,
} from '@eco-metrics/shared';

export const REFORESTATION_CATEGORY: EcoCategory = ECO_CATEGORIES.REFORESTATION;

/** Snapshot keys: one per live endpoint, so one section failing never serves another's data. */
export const REFORESTATION_SNAPSHOT_KEYS = {
  forestComposition: 'reforestation-forest-composition',
  forestExpansion: 'reforestation-forest-expansion',
} as const;

/** Catalog ids of the bundled datasets. */
export const REFORESTATION_CATALOG_IDS = {
  potapov: 'reforestation-potapov',
  mangroves: 'reforestation-mangroves',
  citedFigures: 'reforestation-cited-figures',
} as const;

/** The files bundled with the module. */
export const REFORESTATION_CITED_FIGURES_FILE = 'reforestation-cited-figures.json';
export const REFORESTATION_POTAPOV_FILE = 'reforestation-potapov.json';

/** First year of the FAOSTAT forest series. */
export const FOREST_COMPOSITION_START_YEAR = 1990;

/** The composition payload is in whole hectares; the source is in thousand hectares. */
export const FOREST_COMPOSITION_UNIT = 'hectares';
export const FOREST_COMPOSITION_DATASET_NAME = 'FAOSTAT Land, Inputs and Sustainability: Land Use';

/**
 * Every FRA chart is requested on its chart tab, with an explicit allowlist of countries, so the
 * OWID World row (the sum of the countries that reported in each period, not a global figure) and
 * the OWID regions are never asked for.
 */
export const FOREST_EXPANSION_CHART_TAB = 'chart';

/** The three FAO FRA 2025 table 1d charts of the OWID provider, with their metadata indicators. */
export const FOREST_EXPANSION_CHARTS = {
  expansion: {
    slug: 'annual-forest-expansion',
    column: '_1d_expansion',
    metadataIndicatorId: 1129222,
  },
  afforestation: {
    slug: 'annual-afforestation',
    column: '_1d_afforestation',
    metadataIndicatorId: 1129224,
  },
  deforestation: {
    slug: 'annual-deforestation',
    column: '_1d_deforestation',
    metadataIndicatorId: 1129225,
  },
} as const;

/** What the indicator metadata must state as unit. */
export const FOREST_EXPANSION_METADATA_UNIT = 'hectares per year';
export const FOREST_EXPANSION_UNIT = 'hectares per year';

/**
 * The OWID year of each FRA 2025 reporting period: the year the period starts, the reference
 * years of the assessment being 1990, 2000, 2010, 2015, 2020 and 2025. The OWID metadata states
 * only `timespan 1990-2020`. A year that is not here (a sixth period) fails loudly instead of
 * being mislabeled.
 */
export const FOREST_EXPANSION_PERIODS: Readonly<Record<number, ForestExpansionPeriod>> = {
  1990: { id: '1990-2000', startYear: 1990, endYear: 2000 },
  2000: { id: '2000-2010', startYear: 2000, endYear: 2010 },
  2010: { id: '2010-2015', startYear: 2010, endYear: 2015 },
  2015: { id: '2015-2020', startYear: 2015, endYear: 2020 },
  2020: { id: '2020-2025', startYear: 2020, endYear: 2025 },
};

/** The periods in order, as the payload serves them. */
export const FOREST_EXPANSION_PERIOD_LIST: readonly ForestExpansionPeriod[] =
  FOREST_EXPANSION_PERIOD_IDS.map(
    (id: ForestExpansionPeriodId) =>
      Object.values(FOREST_EXPANSION_PERIODS).find(
        (period) => period.id === id,
      ) as ForestExpansionPeriod,
  );

/** At least this many countries must be listed, and each period needs this many with an expansion value. */
export const FOREST_EXPANSION_MIN_COUNTRIES = 100;
export const FOREST_EXPANSION_MIN_COUNTRIES_PER_PERIOD = 50;

/** Mangroves: the unit and the dataset name served in the bundled payload. */
export const MANGROVES_UNIT = 'square kilometres';
export const MANGROVES_DATASET_NAME = 'Global Mangrove Watch';
export const MANGROVES_FILE = 'reforestation-mangroves.json';

/** Largest share the bundled net change may differ from `gain - loss`, as a share of the larger. */
export const POTAPOV_NET_TOLERANCE = 0.005;

/** The number of countries with a net gain the bundled file must record (the dataset is closed). */
export const POTAPOV_EXPECTED_NET_GAIN_COUNTRIES = 43;

/** Open license of the Potapov et al. dataset and paper. */
export const POTAPOV_LICENSE: DataSourceLicense = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};

/**
 * Producer of the Potapov et al. dataset. Mirrors `REFORESTATION_SOURCE` of
 * `scripts/lib/reforestation-source.mjs` (a test pins the two together).
 */
export const POTAPOV_ORIGIN: DataSourceOrigin = {
  producer: 'Potapov et al.',
  title: 'Global 2000-2020 land cover and land use change dataset: net tree cover change',
  url: 'https://doi.org/10.3389/frsen.2022.856903',
  license: POTAPOV_LICENSE,
  notice: 'Accessed through Global Nature Watch',
  citation:
    'Potapov, P., Hansen, M.C., Pickens, A., Hernandez-Serna, A., Tyukavina, A., Turubanova, S., ' +
    'Zalles, V., Li, X., Khan, A., Stolle, F., Harris, N., Song, X-P., Baggett, A., Kommareddy, I. ' +
    'and Kommareddy, A. (2022). The Global 2000-2020 Land Cover and Land Use Change Dataset ' +
    'Derived From the Landsat Archive: First Results. Frontiers in Remote Sensing, 3. ' +
    'https://doi.org/10.3389/frsen.2022.856903; summarized by country through Global Nature Watch.',
};

/** Open license of Global Mangrove Watch. */
export const MANGROVES_LICENSE: DataSourceLicense = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};

/**
 * Producer of the mangrove data: the Zenodo record page of the release the bundled file comes
 * from. Mirrors `MANGROVES_SOURCE` of `scripts/lib/mangroves-source.mjs` (a test pins them).
 */
export const MANGROVES_ORIGIN: DataSourceOrigin = {
  producer: 'Global Mangrove Watch',
  title: 'Global Mangrove Watch: Timeseries of Mangrove Extent',
  url: 'https://doi.org/10.5281/zenodo.21346457',
  license: MANGROVES_LICENSE,
  notice: '©Global Mangrove Watch',
  citation:
    'Bunting, P., Hilarides, L., Rosenqvist, A., Oakes, G., Castro Brandão Vaz dos Santos, P., ' +
    'Worthington, T., Rosenqvist, J., Zanaga, D., Van De Kerchove, R., Tadono, T. and Kobayashi, ' +
    'K. (2026). Global Mangrove Watch: Timeseries of Mangrove Extent (Version 4.1.12) [Data set]. ' +
    'Zenodo. https://doi.org/10.5281/zenodo.21346457',
};

/** Year the mangrove dataset version was published (13 Jul 2026). */
export const MANGROVES_PUBLISHED_YEAR = 2026;
export const POTAPOV_PUBLISHED_YEAR = 2022;

/** Licenses that count as open: only a work under one of these is listed with a license. */
export const OPEN_LICENSE_NAMES: readonly string[] = ['CC BY 4.0'];

/**
 * Names of the mangrove countries the FAOSTAT name table of the site does not list (FAOSTAT
 * counts Taiwan inside China and has no area for the others). Same spelling as the other pages.
 */
export const MANGROVE_EXTRA_COUNTRY_NAMES: Readonly<Record<string, string>> = {
  ATF: 'French Southern Territories',
  CCK: 'Cocos Islands',
  IOT: 'British Indian Ocean Territory',
  TWN: 'Taiwan',
};

/** The mangroves file spans these years at least (the transform checks the rest). */
export const MANGROVES_START_YEAR = 1985;
