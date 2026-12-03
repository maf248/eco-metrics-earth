#!/usr/bin/env node
/**
 * Generates the static glacier mass change dataset bundled with the API: the GlaMBIE 1.0.0 global
 * and regional results for the calendar years 2000 to 2023 (WGMS and ESA), open access with citation.
 *
 *   npm run data:glacier-melting -- <folder> --retrieved YYYY-MM-DD
 *
 * The folder is a local copy of the release's `calendar_years` folder (see
 * `docs/data-sources/glacier-melting.md`). The retrieval date is an argument, never the clock, so
 * the same files always give the same bytes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { format, resolveConfig } from 'prettier';

import { GLAMBIE_REGIONS, GLOBAL_FILE, regionFile } from './lib/glacier-melting-source.mjs';
import { buildGlambieDataset } from './lib/glacier-melting-transform.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = resolve(
  repoRoot,
  'apps/api/src/modules/glacier-melting/data/glacier-melting-glambie.json',
);

function parseArguments(argv) {
  const args = argv.slice(2);
  const retrievedAt = args.indexOf('--retrieved');
  const retrieved = retrievedAt === -1 ? undefined : args[retrievedAt + 1];
  const folder = args.find(
    (arg, position) => !arg.startsWith('--') && position !== retrievedAt + 1,
  );
  if (!folder || !retrieved || !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('Usage: generate-glacier-melting-data.mjs <folder> --retrieved YYYY-MM-DD');
  }
  return { folder: resolve(folder), retrieved };
}

try {
  const { folder, retrieved } = parseArguments(process.argv);
  const files = Object.fromEntries(
    [GLOBAL_FILE, ...GLAMBIE_REGIONS.map(regionFile)].map((name) => [
      name,
      readFileSync(join(folder, name), 'utf8'),
    ]),
  );

  const config = (await resolveConfig(OUT_FILE)) ?? {};
  writeFileSync(
    OUT_FILE,
    await format(JSON.stringify(buildGlambieDataset({ files, retrieved })), {
      ...config,
      filepath: OUT_FILE,
    }),
  );
  console.log(`Wrote ${OUT_FILE}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
