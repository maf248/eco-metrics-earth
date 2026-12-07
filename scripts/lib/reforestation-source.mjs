/**
 * Identity of the Global Forest Watch (GFW) dataset behind the bundled Potapov et al. net tree cover
 * change file, and the Data API requests that read it. No file or network access, so Jest can
 * import it; `scripts/generate-reforestation-data.mjs` wraps it with the requests and the output
 * file.
 *
 * The Data API needs a free key (`x-api-key`). The key is read from the `GFW_API_KEY` environment
 * variable by the generator only: it is never part of this identity, a URL, a log line or a file.
 */

export const REFORESTATION_SOURCE = {
  baseUrl: 'https://data-api.globalforestwatch.org',
  dataset: 'umd_adm0_net_tree_cover_change_from_height',
  version: 'v202503',
  title: 'UMD Net Tree Cover Change (from height, adm0)',
  startYear: 2000,
  endYear: 2020,
  /** Every area, in hectares. */
  unit: 'hectares',
  license: {
    name: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  },
  publishedYear: 2022,
  doi: '10.3389/frsen.2022.856903',
  doiUrl: 'https://doi.org/10.3389/frsen.2022.856903',
  /** Credit the GFW metadata asks for when the data is displayed. */
  credit: 'Accessed through Global Nature Watch',
  citation:
    'Potapov, P., Hansen, M.C., Pickens, A., Hernandez-Serna, A., Tyukavina, A., Turubanova, S., ' +
    'Zalles, V., Li, X., Khan, A., Stolle, F., Harris, N., Song, X-P., Baggett, A., Kommareddy, I. ' +
    'and Kommareddy, A. (2022). The Global 2000-2020 Land Cover and Land Use Change Dataset ' +
    'Derived From the Landsat Archive: First Results. Frontiers in Remote Sensing, 3. ' +
    'https://doi.org/10.3389/frsen.2022.856903; summarized by country through Global Nature Watch.',
  /** Where a user gets the free key. */
  keyHelpUrl: 'https://www.globalforestwatch.org/help/developers/guides/create-and-use-an-api-key/',
};

/** Name of the environment variable that holds the key; the generator is its only reader. */
export const API_KEY_VARIABLE = 'GFW_API_KEY';

/** The columns the transform reads (units to verify with `--probe`). */
export const FIELDS = {
  code: 'gid_0',
  name: 'name_0',
  subnational: 'gid_1',
  extent: 'extent_00',
  gain: 'gain',
  loss: 'loss',
  net: 'net',
};

/**
 * A net-gain country, as the page counts it: at least `MIN_BASELINE_HA` of tree extent in 2000 (so
 * that very small territories do not count) and a positive net change from 2000 to 2020. It is
 * computed from the dataset itself. The "36 countries" of a 2022 WRI article (with a "net gain
 * above 1%" threshold) cannot be reproduced from the public dataset (30 to 32 countries with that
 * threshold, every version), so it is not used.
 */
export const MIN_BASELINE_HA = 100000;

/** The count of the recorded run (v202503); a different count is reviewed by hand, never accepted silently. */
export const EXPECTED_NET_GAIN_COUNTRIES = 43;

/**
 * Global totals the data must reproduce: the 130.9 Mha gain reported by Potapov et al. (2022) and
 * the -100.6 Mha net change of the dataset (v202503, checked 7 December 2026).
 */
export const EXPECTED_GLOBAL_GAIN_HA = 130_900_000;
export const EXPECTED_GLOBAL_NET_HA = -100_600_000;
export const GLOBAL_TOLERANCE = 0.02;
/** The net change must be clearly a loss: below this many hectares. */
export const MAX_GLOBAL_NET_HA = -100_000_000;

/** `net` may differ from `gain - loss` by this share of the larger of the two (or 1 ha). */
export const NET_TOLERANCE = 0.005;

export const QUERY_SQL = `SELECT ${FIELDS.code}, ${FIELDS.name}, ${FIELDS.subnational}, ${FIELDS.extent}, ${FIELDS.gain}, ${FIELDS.loss}, ${FIELDS.net} FROM data`;

/** Every column the probe prints the numbers of, besides the identifiers. */
export const PROBE_FIELDS = [
  FIELDS.code,
  FIELDS.name,
  FIELDS.subnational,
  'stable',
  FIELDS.loss,
  FIELDS.gain,
  'disturb',
  FIELDS.net,
  FIELDS.extent,
  'change',
  'gfw_area__ha',
];

/** URL of a SQL query on the dataset (the JSON endpoint; the key goes in a header, never here). */
export function buildQueryUrl(sql) {
  const { baseUrl, dataset, version } = REFORESTATION_SOURCE;
  return `${baseUrl}/dataset/${dataset}/${version}/query/json?sql=${encodeURIComponent(sql)}`;
}

export function buildMetadataUrl() {
  const { baseUrl, dataset, version } = REFORESTATION_SOURCE;
  return `${baseUrl}/dataset/${dataset}/${version}`;
}
