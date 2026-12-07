#!/usr/bin/env node
/**
 * Generates the static tree cover change dataset bundled with the API: Potapov et al. net tree
 * cover change 2000 to 2020 by country (CC BY 4.0), read from the Global Forest Watch Data API.
 *
 *   GFW_API_KEY="$(cat <file>)" npm run data:reforestation -- --retrieved YYYY-MM-DD
 *   GFW_API_KEY="$(cat <file>)" npm run data:reforestation -- --retrieved YYYY-MM-DD --probe
 *
 * The Data API needs a free key. It is read from the `GFW_API_KEY` environment variable only (never
 * a file of the repository, never CI, never an application variable) and is never printed. `--probe`
 * prints the field names, row counts and one country's numbers (to verify units and the country-row
 * selection) and writes nothing. The retrieval date is an argument, never the clock, so the same
 * answers always give the same bytes. See `docs/data-sources/reforestation.md`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { format, resolveConfig } from 'prettier';

import { generate, parseRetrieved, probe, readApiKey, scrub } from './lib/reforestation-reader.mjs';
import { parseCrosswalk } from './lib/waste-recycling-transform.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = resolve(
  repoRoot,
  'apps/api/src/modules/reforestation/data/reforestation-potapov.json',
);

async function main() {
  const retrieved = parseRetrieved(process.argv);
  const apiKey = readApiKey(process.env);

  if (process.argv.includes('--probe')) {
    for (const line of await probe({ apiKey })) console.log(scrub(line, apiKey));
    return;
  }

  const crosswalk = parseCrosswalk(
    readFileSync(resolve(repoRoot, 'packages/shared/src/lib/country-codes.ts'), 'utf8'),
  );
  const { dataset, dropped } = await generate({ apiKey, retrieved, crosswalk });

  const config = (await resolveConfig(OUT_FILE)) ?? {};
  writeFileSync(OUT_FILE, await format(JSON.stringify(dataset), { ...config, filepath: OUT_FILE }));

  console.log(`Wrote ${dataset.countries.length} countries to ${OUT_FILE}`);
  console.log(
    `Global gain ${dataset.globalGain} ha, loss ${dataset.globalLoss} ha, net ${dataset.globalNet} ha`,
  );
  console.log(`Countries with a net gain: ${dataset.netGainCountries}`);
  if (dropped.length > 0) {
    console.log(`Left out of the countries (not in the allowlist): ${dropped.join(', ')}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    // The key is never part of a message; `scrub` is a second guard for an error from `fetch`.
    console.error(scrub(error instanceof Error ? error.message : error, process.env.GFW_API_KEY));
    process.exit(1);
  });
}
