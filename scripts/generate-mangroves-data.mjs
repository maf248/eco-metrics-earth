#!/usr/bin/env node
/**
 * Generates the static mangroves dataset bundled with the API: Global Mangrove Watch (CC BY 4.0)
 * extent, gain and loss of the World and of every country with data, read from the Mangrove Atlas
 * API (no key).
 *
 *   npm run data:mangroves -- --retrieved YYYY-MM-DD
 *
 * The retrieval date is an argument, never the clock, so the same answers always give the same
 * bytes. Countries are requested by the numeric `id` of `/locations`, never by the UUID, with at
 * most `MANGROVES_REQUESTS.maxConcurrency` requests in flight; a `429` or `5xx` answer is retried
 * with a growing delay. See `docs/data-sources/reforestation.md`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { format, resolveConfig } from 'prettier';

import { parseCrosswalk } from './lib/waste-recycling-transform.mjs';
import { generate, parseRetrieved } from './lib/mangroves-reader.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = resolve(
  repoRoot,
  'apps/api/src/modules/reforestation/data/reforestation-mangroves.json',
);

async function main() {
  const retrieved = parseRetrieved(process.argv);
  const crosswalk = parseCrosswalk(
    readFileSync(resolve(repoRoot, 'packages/shared/src/lib/country-codes.ts'), 'utf8'),
  );
  const { dataset, nulledYears } = await generate({ retrieved, crosswalk });

  const config = (await resolveConfig(OUT_FILE)) ?? {};
  writeFileSync(OUT_FILE, await format(JSON.stringify(dataset), { ...config, filepath: OUT_FILE }));

  const world = dataset.entities[0];
  console.log(`Wrote ${dataset.entities.length - 1} countries and the World to ${OUT_FILE}`);
  console.log(
    `World extent ${dataset.endYear}: ${world.extent.at(-1)} km2 (${dataset.startYear}: ${world.extent[0]} km2)`,
  );
  console.log(`Years with gain and loss left out: ${JSON.stringify(nulledYears)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
