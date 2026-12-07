/**
 * Reads the Mangrove Atlas API for `scripts/generate-mangroves-data.mjs`: polite requests (a
 * `429` or `5xx` answer is retried with a growing delay, at most `maxConcurrency` in flight) and the
 * transform of what they return. No file access and no `prettier`, so Jest can import it.
 */
import {
  MANGROVES_REQUESTS,
  MANGROVES_WIDGETS,
  WORLD_LOCATION_ID,
  buildLocationsUrl,
  buildWidgetUrl,
} from './mangroves-source.mjs';
import { buildMangrovesDataset, parseLocations } from './mangroves-transform.mjs';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export function parseRetrieved(argv) {
  const at = argv.indexOf('--retrieved');
  const retrieved = at === -1 ? undefined : argv[at + 1];
  if (!retrieved || !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('Usage: generate-mangroves-data.mjs --retrieved YYYY-MM-DD');
  }
  return retrieved;
}

/** Reads one URL as JSON, retrying on 429 and 5xx; any other failure is an error. */
export async function fetchJson(url, { fetchFn = fetch, wait = sleep } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetchFn(url, {
      headers: { 'User-Agent': MANGROVES_REQUESTS.userAgent },
    });
    if (response.ok) {
      return response.json();
    }
    if (
      (response.status !== 429 && response.status < 500) ||
      attempt === MANGROVES_REQUESTS.maxAttempts
    ) {
      throw new Error(`${url} answered HTTP ${response.status}`);
    }
    await wait(MANGROVES_REQUESTS.retryDelayMs * attempt);
  }
}

/** Runs `task` over `items` with at most `limit` in flight; results keep the order of `items`. */
export async function mapWithLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/** Reads the World and every country of `/locations` and builds the dataset. */
export async function generate({ retrieved, crosswalk, fetchFn = fetch, wait = sleep }) {
  const options = { fetchFn, wait };
  const locations = parseLocations(await fetchJson(buildLocationsUrl(), options));

  const readLocation = async (location) => ({
    extent: await fetchJson(buildWidgetUrl(MANGROVES_WIDGETS.extent, location), options),
    netChange: await fetchJson(buildWidgetUrl(MANGROVES_WIDGETS.netChange, location), options),
  });

  const world = {
    ...(await readLocation(WORLD_LOCATION_ID)),
    restoration: await fetchJson(
      buildWidgetUrl(MANGROVES_WIDGETS.restoration, WORLD_LOCATION_ID),
      options,
    ),
  };
  const countries = await mapWithLimit(
    locations,
    MANGROVES_REQUESTS.maxConcurrency,
    async ({ iso, id, name }) => ({ iso, name, ...(await readLocation(id)) }),
  );
  return buildMangrovesDataset({ world, countries, crosswalk, retrieved });
}
