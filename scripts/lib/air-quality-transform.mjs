/**
 * Pure transform of the AQLI, SatPM and McDuffie et al. files into the bundled air quality
 * datasets. No file or network access, so Jest can import it;
 * `scripts/generate-air-quality-data.mjs` wraps it with the source files and the output files.
 */

import { AIR_QUALITY_SOURCES } from './air-quality-source.mjs';

const WORLD_CODE = 'OWID_WRL';
const KOSOVO_AQLI_CODE = 'XKO';
const KOSOVO_CODE = 'OWID_KOS';
const KOSOVO_ISO2 = 'XK';

/** Thresholds (µg/m³) kept from the SatPM file. */
const GUIDELINE = 5;
const EXTREME = 35;

/** Columns of the McDuffie workbook, by source group. */
export const SOURCE_GROUPS = {
  homes: [
    'Residential Coal Combustion',
    'Residential Biofuel Combustion',
    'Residential Other Combustion',
  ],
  windblownDust: ['Windblown Dust'],
  industry: ['Industry Coal', 'Industry NonCoal'],
  energy: ['Energy Coal', 'Energy NonCoal'],
  otherDust: ['AFCID Dust'],
  agriculture: ['Agriculture'],
  transport: ['Road Transport', 'NonRoad Transport', 'International Shipping'],
  waste: ['Waste'],
  fires: ['Agricultural Waste Burning', 'Other Open Fire'],
  other: ['Commercial Combustion', 'Other Combustion', 'Solvent', 'Remaining Sources'],
};

const NAME_HEADER = 'Country Name';
/** Deaths: a number for countries and regions, a dash for the cities the dataset leaves out. */
const DEATHS_HEADER = 'GBD2019 CRF';
const SHARE_SUFFIX = ' Contribution (%)';
const GLOBAL_ROW = 'Global';
/** The model subtracts simulations, which leaves small negative residues; larger ones are errors. */
const LOWEST_RESIDUE = -1.5;
const SUM_TOLERANCE = 1;

export const REGION_ROWS = new Set([
  'Andean_Latin_America',
  'Australasia',
  'Caribbean',
  'Central_Asia',
  'Central_Europe',
  'Central_Latin_America',
  'Central_Sub_Saharan_Africa',
  'East_Asia',
  'Eastern_Europe',
  'Eastern_Sub_Saharan_Africa',
  'High_income_Asia_Pacific',
  'High_income_North_America',
  'North_Africa_and_Middle_East',
  'Oceania',
  'South_Asia',
  'Southeast_Asia',
  'Southern_Latin_America',
  'Southern_Sub_Saharan_Africa',
  'Tropical_Latin_America',
  'Western_Europe',
  'Western_Sub_Saharan_Africa',
]);

/** Workbook names that differ from the site's names by more than spelling marks. */
export const COUNTRY_ALIASES = {
  Czech_Republic: 'CZE',
  Democratic_Republic_of_the_Congo: 'COD',
  Federated_States_of_Micronesia: 'FSM',
  Macedonia: 'MKD',
  Russian_Federation: 'RUS',
  The_Bahamas: 'BHS',
  The_Gambia: 'GMB',
  Timor_Leste: 'TLS',
  Virgin_Islands_US: 'VIR',
};

const roundTo = (value, decimals) => {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return rounded === 0 ? 0 : rounded;
};

/** Parses a CSV with quoted cells into one object per row, keyed by header. */
export function parseCsv(text) {
  const rows = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) =>
        quoted === undefined ? plain : quoted.replaceAll('""', '"'),
      ),
    );
  const [header, ...body] = rows;
  return body.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])));
}

function requireColumns(rows, columns, label) {
  const missing = columns.filter((column) => !(column in (rows[0] ?? {})));
  if (missing.length > 0) {
    throw new Error(`${label} is missing the columns: ${missing.join(', ')}`);
  }
}

/** A finite number, or `null` for a blank or `NA` cell. */
function numberOrNull(text) {
  const trimmed = String(text).trim();
  if (trimmed === '' || trimmed === 'NA') {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    throw new TypeError(`Unexpected number "${text}"`);
  }
  return value;
}

/** Display names of the site's places by entity code, from the live PM2.5 chart's CSV. */
export function placeNames(csv) {
  const rows = parseCsv(csv);
  requireColumns(rows, ['entity', 'code'], 'The PM2.5 chart');
  return new Map(rows.filter(({ code }) => code !== '').map(({ entity, code }) => [code, entity]));
}

function iso2Of(code, crosswalk) {
  return code === KOSOVO_CODE ? KOSOVO_ISO2 : (crosswalk.get(code) ?? null);
}

function isPlace(code, names, crosswalk) {
  return names.has(code) && iso2Of(code, crosswalk) !== null;
}

const byName = (a, b) => a.name.localeCompare(b.name, 'en') || a.code.localeCompare(b.code, 'en');

function yearRange(years) {
  const startYear = Math.min(...years);
  const endYear = Math.max(...years);
  return { startYear, endYear, length: endYear - startYear + 1 };
}

/** Years of life lost per place, and the population-weighted world average. */
export function buildLifeExpectancy({ csv, names, crosswalk, retrieved }) {
  const rows = parseCsv(csv);
  requireColumns(rows, ['iso_alpha3', 'population', 'year', 'llpp_who'], 'The AQLI file');
  const { startYear, endYear, length } = yearRange(rows.map(({ year }) => Number(year)));

  const places = new Map();
  const weighted = Array.from({ length }, () => ({ years: 0, people: 0 }));
  for (const row of rows) {
    const code = row.iso_alpha3 === KOSOVO_AQLI_CODE ? KOSOVO_CODE : row.iso_alpha3;
    const population = numberOrNull(row.population) ?? 0;
    const yearsLost = numberOrNull(row.llpp_who);
    if (population === 0) {
      continue;
    }
    const index = Number(row.year) - startYear;
    if (yearsLost !== null) {
      weighted[index].years += yearsLost * population;
      weighted[index].people += population;
    }
    if (!isPlace(code, names, crosswalk)) {
      continue;
    }
    const place = places.get(code) ?? {
      code,
      iso2: iso2Of(code, crosswalk),
      name: names.get(code),
      population: Math.round(population),
      yearsLost: new Array(length).fill(null),
    };
    if (place.population !== Math.round(population)) {
      throw new Error(`${code}: the population changes between years`);
    }
    place.yearsLost[index] = yearsLost === null ? null : roundTo(yearsLost, 2);
    places.set(code, place);
  }

  const world = {
    code: WORLD_CODE,
    iso2: null,
    name: 'World',
    population: Math.round(Math.max(...weighted.map(({ people }) => people))),
    yearsLost: weighted.map(({ years, people }) =>
      people === 0 ? null : roundTo(years / people, 2),
    ),
  };
  return {
    lastUpdated: AIR_QUALITY_SOURCES.lifeExpectancy.lastUpdated,
    retrieved,
    startYear,
    endYear,
    entities: [world, ...[...places.values()].sort(byName)],
  };
}

const POPULATION_COLUMN = 'Total Population [million people]';
const shareColumn = (threshold) => `% pop >= ${threshold} ug/m3 [%]`;

/** World shares of people above the two thresholds: regional shares weighted by population. */
export function buildExposure({ csv, retrieved }) {
  const rows = parseCsv(csv);
  requireColumns(
    rows,
    ['Region', 'Year', POPULATION_COLUMN, shareColumn(GUIDELINE), shareColumn(EXTREME)],
    'The SatPM file',
  );
  const { startYear, endYear, length } = yearRange(rows.map(({ Year }) => Number(Year)));
  const totals = Array.from({ length }, () => ({ people: 0, guideline: 0, extreme: 0 }));
  for (const row of rows) {
    const total = totals[Number(row.Year) - startYear];
    const [people, guideline, extreme] = [
      POPULATION_COLUMN,
      shareColumn(GUIDELINE),
      shareColumn(EXTREME),
    ].map((column) => numberOrNull(row[column]));
    if (people === null || guideline === null || extreme === null) {
      throw new Error(`${row.Region}, ${row.Year}: a blank population or share`);
    }
    total.people += people;
    total.guideline += people * guideline;
    total.extreme += people * extreme;
  }
  if (totals.some(({ people }) => people === 0)) {
    throw new Error('The SatPM file has a year without population');
  }
  return {
    lastUpdated: AIR_QUALITY_SOURCES.exposure.lastUpdated,
    retrieved,
    startYear,
    endYear,
    aboveGuideline: totals.map(({ guideline, people }) => roundTo(guideline / people, 1)),
    aboveExtreme: totals.map(({ extreme, people }) => roundTo(extreme / people, 1)),
  };
}

const normalize = (name) => name.toLowerCase().replaceAll(/[^a-z]/g, '');

/** First column of each header, without the share suffix. */
function headerIndex(row) {
  const index = new Map();
  row.forEach((cell, position) => {
    if (typeof cell === 'string') {
      const name = cell.trim().replace(SHARE_SUFFIX, '');
      if (!index.has(name)) {
        index.set(name, position);
      }
    }
  });
  return index;
}

function groupShares(row, index, label) {
  let sum = 0;
  const shares = Object.fromEntries(
    Object.entries(SOURCE_GROUPS).map(([group, columns]) => {
      const total = columns.reduce((partial, column) => {
        const value = row[index.get(column)];
        if (typeof value !== 'number') {
          throw new TypeError(`${label}: "${column}" is not a number`);
        }
        return partial + value;
      }, 0);
      if (total < LOWEST_RESIDUE) {
        throw new Error(`${label}: "${group}" is ${total}`);
      }
      sum += total;
      return [group, roundTo(Math.max(0, total), 1)];
    }),
  );
  if (Math.abs(sum - 100) > SUM_TOLERANCE) {
    throw new Error(`${label}: the shares add up to ${sum}`);
  }
  return shares;
}

/** Shares of PM2.5 by source group for the World and every country of the workbook. */
export function buildSources({ rows, names, crosswalk, retrieved }) {
  const headerAt = rows.findIndex((row) => row[0] === NAME_HEADER);
  if (headerAt === -1) {
    throw new Error(`The workbook has no "${NAME_HEADER}" row`);
  }
  const index = headerIndex(rows[headerAt]);
  const missing = [...Object.values(SOURCE_GROUPS).flat(), DEATHS_HEADER].filter(
    (column) => !index.has(column),
  );
  if (missing.length > 0) {
    throw new Error(`The workbook is missing the columns: ${missing.join(', ')}`);
  }
  const codes = new Map([...names].map(([code, name]) => [normalize(name), code]));

  let world;
  const countries = [];
  for (const row of rows.slice(headerAt + 1)) {
    const rowName = row[0];
    if (
      typeof rowName !== 'string' ||
      typeof row[index.get(DEATHS_HEADER)] !== 'number' ||
      REGION_ROWS.has(rowName)
    ) {
      continue;
    }
    if (rowName === GLOBAL_ROW) {
      world = {
        code: WORLD_CODE,
        iso2: null,
        name: 'World',
        shares: groupShares(row, index, rowName),
      };
      continue;
    }
    const code = COUNTRY_ALIASES[rowName] ?? codes.get(normalize(rowName));
    if (code === undefined || !isPlace(code, names, crosswalk)) {
      throw new Error(`Unknown row "${rowName}" in the workbook`);
    }
    countries.push({
      code,
      iso2: iso2Of(code, crosswalk),
      name: names.get(code),
      shares: groupShares(row, index, rowName),
    });
  }
  if (!world) {
    throw new Error(`The workbook has no "${GLOBAL_ROW}" row`);
  }
  return {
    lastUpdated: AIR_QUALITY_SOURCES.sources.lastUpdated,
    retrieved,
    year: AIR_QUALITY_SOURCES.sources.dataYear,
    entities: [world, ...countries.sort(byName)],
  };
}
