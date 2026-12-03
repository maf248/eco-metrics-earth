/**
 * Pure transform of the GlaMBIE calendar-year files into the bundled glacier mass change dataset.
 * No file or network access, so Jest can import it; `scripts/generate-glacier-melting-data.mjs`
 * wraps it with the source folder and the output file.
 */

import {
  GLAMBIE_REGIONS,
  GLAMBIE_SOURCE,
  GLOBAL_FILE,
  GLOBAL_REGION,
  regionFile,
} from './glacier-melting-source.mjs';

const HEADER =
  'start_dates,end_dates,glacier_area,region,combined_gt,combined_gt_errors,combined_mwe,combined_mwe_errors';
const COLUMNS = HEADER.split(',');

/** The regions add up to the global value within this many gigatonnes in every year. */
const SUM_TOLERANCE_GT = 0.01;
const GT_DECIMALS = 2;
const MWE_DECIMALS = 3;

function round(value, decimals) {
  const factor = 10 ** decimals;
  // `+ 0` turns a rounded -0 into 0.
  return Math.round(value * factor) / factor + 0;
}

/** Parses one file into its 24 rows of finite numbers, or throws naming the file. */
function parseFile(name, text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines[0]?.trim() !== HEADER) {
    throw new Error(`${name}: the header is not "${HEADER}"`);
  }
  const expectedRows = GLAMBIE_SOURCE.endYear - GLAMBIE_SOURCE.startYear + 1;
  if (lines.length - 1 !== expectedRows) {
    throw new Error(
      `${name}: expected the ${expectedRows} calendar years ${GLAMBIE_SOURCE.startYear} to ${GLAMBIE_SOURCE.endYear}, got ${lines.length - 1} rows`,
    );
  }

  return lines.slice(1).map((line, index) => {
    const year = GLAMBIE_SOURCE.startYear + index;
    const cells = line.split(',');
    if (cells.length !== COLUMNS.length) {
      throw new Error(`${name} ${year}: expected ${COLUMNS.length} columns, got ${cells.length}`);
    }
    const row = Object.fromEntries(COLUMNS.map((column, position) => [column, cells[position]]));
    if (row.start_dates !== `${year}.0` || row.end_dates !== `${year + 1}.0`) {
      throw new Error(
        `${name} ${year}: the period is ${row.start_dates} to ${row.end_dates}, not the calendar year`,
      );
    }
    const numbers = {};
    for (const column of COLUMNS.filter((column) => column !== 'region')) {
      const value = row[column].trim() === '' ? Number.NaN : Number(row[column]);
      if (!Number.isFinite(value)) {
        throw new TypeError(`${name} ${year}: ${column} "${row[column]}" is not a finite number`);
      }
      numbers[column] = value;
    }
    return { year, region: row.region, ...numbers };
  });
}

function parseRegionFile(files, name, region) {
  if (!(name in files)) {
    throw new Error(`${name}: the file is missing`);
  }
  const rows = parseFile(name, files[name]);
  const mismatch = rows.find((row) => row.region !== region);
  if (mismatch) {
    throw new Error(
      `${name} ${mismatch.year}: the region column is "${mismatch.region}", expected "${region}"`,
    );
  }
  return rows;
}

/**
 * Builds the dataset from the file texts by name (`0_global.csv`, `1_alaska.csv`, ...). Throws,
 * naming the file or year, when a file is missing, unknown, not the 24 calendar years, has a
 * non-finite number or a region column that does not match its name, or when the regional
 * `combined_gt` do not add up to the global one.
 */
export function buildGlambieDataset({ files, retrieved }) {
  const known = new Set([GLOBAL_FILE, ...GLAMBIE_REGIONS.map(regionFile)]);
  const unknown = Object.keys(files).find((name) => !known.has(name));
  if (unknown !== undefined) {
    throw new Error(`${unknown}: not a known GlaMBIE region file`);
  }

  const global = parseRegionFile(files, GLOBAL_FILE, GLOBAL_REGION);
  const regions = GLAMBIE_REGIONS.map((region) => ({
    region,
    rows: parseRegionFile(files, regionFile(region), region.slug),
  }));

  global.forEach(({ year, combined_gt: total }, index) => {
    const sum = regions.reduce((acc, { rows }) => acc + rows[index].combined_gt, 0);
    if (Math.abs(sum - total) > SUM_TOLERANCE_GT) {
      throw new Error(
        `${year}: the regions add up to ${sum.toFixed(3)} Gt, the global file says ${total.toFixed(3)} Gt`,
      );
    }
  });

  const series = (rows, column, decimals) => rows.map((row) => round(row[column], decimals));

  return {
    lastUpdated: GLAMBIE_SOURCE.releaseDate,
    retrieved,
    startYear: GLAMBIE_SOURCE.startYear,
    endYear: GLAMBIE_SOURCE.endYear,
    global: {
      gt: series(global, 'combined_gt', GT_DECIMALS),
      gtError: series(global, 'combined_gt_errors', GT_DECIMALS),
      mwe: series(global, 'combined_mwe', MWE_DECIMALS),
    },
    regions: regions.map(({ region, rows }) => ({
      id: region.slug,
      number: region.number,
      gt: series(rows, 'combined_gt', GT_DECIMALS),
      mwe: series(rows, 'combined_mwe', MWE_DECIMALS),
    })),
  };
}
