#!/usr/bin/env node
/**
 * Generates the static plastic pollution dataset bundled with the API: the six OECD plastics
 * dataflows (Global Plastics Outlook and its policy scenarios, CC BY 4.0), downloaded from the OECD
 * SDMX API (no key).
 *
 *   npm run data:plastic-pollution -- --retrieved YYYY-MM-DD
 *
 * The retrieval date is an argument, never the clock, so the same downloads always give the same
 * bytes. A `429` or `5xx` answer is retried; any other failure is an error. Review the diff, then
 * update `contentHash` and `lastModified` of `PLASTIC_DATAFLOWS` with the values recorded in the
 * output (`sources`); see `docs/data-sources/plastic-pollution.md`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { format, resolveConfig } from 'prettier';

import {
  PLASTIC_DATAFLOWS,
  buildDataflowUrl,
  normalizeLastModified,
} from './lib/plastic-pollution-source.mjs';
import { buildPlasticDataset } from './lib/plastic-pollution-transform.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = resolve(
  repoRoot,
  'apps/api/src/modules/plastic-pollution/data/plastic-pollution-oecd.json',
);

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function parseRetrieved(argv) {
  const at = argv.indexOf('--retrieved');
  const retrieved = at === -1 ? undefined : argv[at + 1];
  if (!retrieved || !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('Usage: generate-plastic-pollution-data.mjs --retrieved YYYY-MM-DD');
  }
  return retrieved;
}

/** Downloads one dataflow, retrying on 429 and 5xx. */
async function download(flow) {
  const url = buildDataflowUrl(flow);
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url);
    if (response.ok) {
      return {
        text: await response.text(),
        lastModified: normalizeLastModified(response.headers.get('last-modified')),
      };
    }
    if ((response.status !== 429 && response.status < 500) || attempt === MAX_ATTEMPTS) {
      throw new Error(`${flow.id}: ${url} answered HTTP ${response.status}`);
    }
    await sleep(RETRY_DELAY_MS * attempt);
  }
}

try {
  const retrieved = parseRetrieved(process.argv);
  const downloads = await Promise.all(PLASTIC_DATAFLOWS.map((flow) => download(flow)));
  const files = Object.fromEntries(
    PLASTIC_DATAFLOWS.map(({ key }, index) => [key, downloads[index].text]),
  );
  const lastModified = Object.fromEntries(
    PLASTIC_DATAFLOWS.map(({ key }, index) => [key, downloads[index].lastModified]).filter(
      ([, value]) => value,
    ),
  );

  const config = (await resolveConfig(OUT_FILE)) ?? {};
  writeFileSync(
    OUT_FILE,
    await format(JSON.stringify(buildPlasticDataset({ files, retrieved, lastModified })), {
      ...config,
      filepath: OUT_FILE,
    }),
  );
  console.log(`Wrote ${OUT_FILE}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
