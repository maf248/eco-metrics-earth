/**
 * Reads the GFW Data API for `scripts/generate-reforestation-data.mjs`: the key goes only in the
 * `x-api-key` header, a `429` or `5xx` answer is retried with a growing delay, and nothing that
 * leaves this module (an error, a probe line) contains the key. No file access and no `prettier`,
 * so Jest can import it.
 */
import {
  API_KEY_VARIABLE,
  PROBE_FIELDS,
  QUERY_SQL,
  REFORESTATION_SOURCE,
  buildQueryUrl,
} from './reforestation-source.mjs';
import { buildTreeCoverChangeDataset } from './reforestation-transform.mjs';

const MAX_ATTEMPTS = 4;
const RETRY_DELAY_MS = 2000;
const PROBE_COUNTRY = 'BRA';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export function parseRetrieved(argv) {
  const at = argv.indexOf('--retrieved');
  const retrieved = at === -1 ? undefined : argv[at + 1];
  if (!retrieved || !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('Usage: generate-reforestation-data.mjs --retrieved YYYY-MM-DD [--probe]');
  }
  return retrieved;
}

/** The key from the environment, or an error that says where to get one (and never shows it). */
export function readApiKey(env) {
  const key = env[API_KEY_VARIABLE];
  if (typeof key !== 'string' || key.trim() === '') {
    throw new Error(
      `${API_KEY_VARIABLE} is not set. Create a free key (${REFORESTATION_SOURCE.keyHelpUrl}), keep it ` +
        `in a file outside the repository and run: ${API_KEY_VARIABLE}="$(cat <file>)" ` +
        'npm run data:reforestation -- --retrieved YYYY-MM-DD',
    );
  }
  return key.trim();
}

/** Replaces every occurrence of the key in a text. */
export function scrub(text, apiKey) {
  return apiKey ? String(text).split(apiKey).join('[key]') : String(text);
}

/** Runs one SQL query and returns its rows; failures name the status, never the key. */
export async function runQuery(sql, { apiKey, fetchFn = fetch, wait = sleep }) {
  const url = buildQueryUrl(sql);
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await fetchFn(url, {
        headers: { 'x-api-key': apiKey, Accept: 'application/json' },
      });
    } catch (error) {
      throw new Error(`The GFW Data API request failed: ${scrub(error?.message ?? error, apiKey)}`);
    }
    if (response.ok) {
      const body = await response.json();
      if (!Array.isArray(body?.data)) {
        throw new TypeError('The GFW Data API answer has no data array');
      }
      return body.data;
    }
    if ((response.status !== 429 && response.status < 500) || attempt === MAX_ATTEMPTS) {
      const hint =
        response.status === 401 || response.status === 403
          ? ' (is the key valid and is it the free key of a GFW account?)'
          : '';
      throw new Error(`The GFW Data API answered HTTP ${response.status}${hint}`);
    }
    await wait(RETRY_DELAY_MS * attempt);
  }
}

/** Reads every row of the dataset and builds the bundled dataset. */
export async function generate({ apiKey, retrieved, crosswalk, fetchFn = fetch, wait = sleep }) {
  const rows = await runQuery(QUERY_SQL, { apiKey, fetchFn, wait });
  return buildTreeCoverChangeDataset({ rows, crosswalk, retrieved });
}

function describeRow(row) {
  return PROBE_FIELDS.map((field) => `${field}=${JSON.stringify(row?.[field] ?? null)}`).join(', ');
}

/**
 * Lines that settle the two things the design leaves to verify: the field names and units, and
 * which rows are the country rows. Prints counts and one country's numbers, never the key.
 */
export async function probe({ apiKey, fetchFn = fetch, wait = sleep }) {
  const options = { apiKey, fetchFn, wait };
  const first = await runQuery(`SELECT ${PROBE_FIELDS.join(', ')} FROM data LIMIT 3`, options);
  const [counts] = await runQuery(
    'SELECT COUNT(*) AS rows, COUNT(gid_1) AS with_gid_1, COUNT(DISTINCT gid_0) AS countries FROM data',
    options,
  );
  const own = await runQuery(
    `SELECT ${PROBE_FIELDS.join(', ')} FROM data WHERE gid_0 = '${PROBE_COUNTRY}' AND gid_1 IS NULL`,
    options,
  );
  const sums = await runQuery(
    `SELECT SUM(gain) AS gain, SUM(loss) AS loss, SUM(net) AS net, SUM(extent_00) AS extent FROM data WHERE gid_0 = '${PROBE_COUNTRY}' AND gid_1 IS NOT NULL`,
    options,
  );
  return [
    `Fields of the first rows: ${Object.keys(first[0] ?? {}).join(', ')}`,
    `First row: ${describeRow(first[0])}`,
    `Rows: ${JSON.stringify(counts)}`,
    `${PROBE_COUNTRY} rows without gid_1: ${own.length}`,
    ...own.map((row) => `${PROBE_COUNTRY} country row: ${describeRow(row)}`),
    `${PROBE_COUNTRY} sum of the rows with gid_1: ${JSON.stringify(sums[0] ?? null)}`,
  ];
}
