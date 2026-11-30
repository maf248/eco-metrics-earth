#!/usr/bin/env node
/**
 * Generates the static air quality datasets bundled with the API: years of life lost (AQLI), world
 * population above PM2.5 thresholds (SatPM) and sources of PM2.5 (McDuffie et al. 2021), all CC BY 4.0.
 *
 *   npm run data:air-quality -- <folder> --retrieved YYYY-MM-DD
 *
 * The folder holds the four files of `INPUT_FILES` (see `docs/data-sources/air-quality.md`). The
 * retrieval date is an argument, never the clock, so the same files always give the same bytes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { strFromU8, unzipSync } from 'fflate';
import { format, resolveConfig } from 'prettier';

import {
  buildExposure,
  buildLifeExpectancy,
  buildSources,
  placeNames,
} from './lib/air-quality-transform.mjs';
import {
  parseCrosswalk,
  readSharedStrings,
  readSheet,
  sheetPaths,
} from './lib/waste-recycling-transform.mjs';

const INPUT_FILES = {
  aqli: 'aqli-gadm0.zip',
  satpm: 'satpm-thresholds.csv',
  sources: 'mcduffie-sectors.xlsx',
  places: 'outdoor-air-pollution-exposure.csv',
};

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = resolve(repoRoot, 'apps/api/src/modules/air-quality/data');

function parseArguments(argv) {
  const args = argv.slice(2);
  const retrievedAt = args.indexOf('--retrieved');
  const retrieved = retrievedAt === -1 ? undefined : args[retrievedAt + 1];
  const folder = args.find(
    (arg, position) => !arg.startsWith('--') && position !== retrievedAt + 1,
  );
  if (!folder || !retrieved || !/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('Usage: generate-air-quality-data.mjs <folder> --retrieved YYYY-MM-DD');
  }
  return { folder: resolve(folder), retrieved };
}

function narrowAqliCsv(archive) {
  const files = unzipSync(new Uint8Array(archive));
  const path = Object.keys(files).find((name) => /^gadm0\/[^/]*_narrow\.csv$/.test(name));
  if (!path) {
    throw new Error('The AQLI archive has no narrow country file');
  }
  return strFromU8(files[path]);
}

function firstSheetRows(workbook) {
  const files = unzipSync(new Uint8Array(workbook));
  const text = (path) => (files[path] ? strFromU8(files[path]) : undefined);
  const paths = sheetPaths(text('xl/workbook.xml'), text('xl/_rels/workbook.xml.rels'));
  const [first] = paths.values();
  return readSheet(text(first), readSharedStrings(text('xl/sharedStrings.xml')));
}

async function writeDataset(name, dataset) {
  const file = join(OUT_DIR, name);
  const config = (await resolveConfig(file)) ?? {};
  writeFileSync(file, await format(JSON.stringify(dataset), { ...config, filepath: file }));
  console.log(`Wrote ${file}`);
}

try {
  const { folder, retrieved } = parseArguments(process.argv);
  const read = (key, encoding) => readFileSync(join(folder, INPUT_FILES[key]), encoding);
  const names = placeNames(read('places', 'utf8'));
  const crosswalk = parseCrosswalk(
    readFileSync(resolve(repoRoot, 'packages/shared/src/lib/country-codes.ts'), 'utf8'),
  );
  const context = { names, crosswalk, retrieved };

  await writeDataset(
    'air-quality-life-expectancy.json',
    buildLifeExpectancy({ ...context, csv: narrowAqliCsv(read('aqli')) }),
  );
  await writeDataset(
    'air-quality-exposure.json',
    buildExposure({ csv: read('satpm', 'utf8'), retrieved }),
  );
  await writeDataset(
    'air-quality-sources.json',
    buildSources({ ...context, rows: firstSheetRows(read('sources')) }),
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
