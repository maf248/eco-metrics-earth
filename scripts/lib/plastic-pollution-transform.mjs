/**
 * Pure transform of the six OECD plastics dataflows (CSV with labels) into the bundled plastic
 * pollution dataset. No file or network access, so Jest can import it;
 * `scripts/generate-plastic-pollution-data.mjs` wraps it with the downloads and the output file.
 *
 * Every value is in millions of tonnes, rounded to 3 decimals. World is the sum of the 15 regions
 * wherever the dataflow has no World row; where it has one (the use breakdown and the
 * projections), the OECD's own row is used after checking that the regions agree with it.
 */
import { createHash } from 'node:crypto';

import {
  OECD_WORLD_CODE,
  PLASTIC_APPLICATIONS,
  PLASTIC_DATAFLOWS,
  PLASTIC_FATE_CODES,
  PLASTIC_REGIONS,
  PLASTIC_SCENARIOS,
} from './plastic-pollution-source.mjs';

const DECIMALS = 3;
/** The regions add up to the OECD's own World row within this share in every year. */
const WORLD_TOLERANCE = 0.005;
/** The waste fates add up to the OECD total within this many millions of tonnes. */
const FATE_TOLERANCE_MT = 0.01;

const USE_YEARS = [1990, 2019];
const WASTE_YEARS = [2000, 2019];
const OUTLOOK_YEARS = [2019, 2060];
const WORLD_ID = 'world';

const REGION_CODES = PLASTIC_REGIONS.map(({ code }) => code);

function round(value) {
  const factor = 10 ** DECIMALS;
  // `+ 0` turns a rounded -0 into 0.
  return Math.round(value * factor) / factor + 0;
}

function range([from, to]) {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

/** Splits one CSV line into cells, honouring double-quoted cells. */
function splitLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

/** The data lines of a CSV (everything after the header, without blank lines). */
function dataLines(text) {
  return text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => line.trim() !== '');
}

/** SHA-256 of the sorted data lines of a CSV: independent of row order and of the header. */
export function hashDataLines(text) {
  return createHash('sha256').update(dataLines(text).sort().join('\n')).digest('hex');
}

/** The header line of a CSV, without a byte order mark or a carriage return. */
export function headerOf(text) {
  return text.replace(/^﻿/, '').split(/\r?\n/)[0].trim();
}

/** Parses one dataflow into rows of header-named cells, or throws naming the dataflow. */
function parseFlow(flow, text) {
  if (typeof text !== 'string') {
    throw new TypeError(`${flow.id}: the file is missing`);
  }
  const header = headerOf(text);
  if (header !== flow.header) {
    throw new Error(`${flow.id}: the header is not the expected one`);
  }
  const names = splitLine(header);
  const lines = dataLines(text);
  if (lines.length === 0) {
    throw new Error(`${flow.id}: the dataflow has no rows`);
  }

  const index = Object.fromEntries(names.map((name, position) => [name, position]));
  const rows = lines.map((line, position) => {
    const cells = splitLine(line);
    if (cells.length !== names.length) {
      throw new Error(
        `${flow.id}: row ${position + 2} has ${cells.length} columns, expected ${names.length}`,
      );
    }
    const cell = (name) => cells[index[name]];
    const year = Number(cell('TIME_PERIOD'));
    const value = cell('OBS_VALUE').trim() === '' ? Number.NaN : Number(cell('OBS_VALUE'));
    const region = cell('REF_AREA');
    if (!Number.isInteger(year)) {
      throw new TypeError(`${flow.id} ${region}: the year "${cell('TIME_PERIOD')}" is not a year`);
    }
    if (!Number.isFinite(value)) {
      throw new TypeError(
        `${flow.id} ${region} ${year}: the value "${cell('OBS_VALUE')}" is not a finite number`,
      );
    }
    return { cell, region, year, value };
  });

  return { flow, rows, hash: hashDataLines(text) };
}

/**
 * An index of the rows of one dataflow: `get(measure, region, rest)` is a Map from year to value,
 * where `rest` are the values of the other dimensions joined with `|`.
 */
function indexRows({ flow, rows }, dimensions) {
  const map = new Map();
  for (const { cell, region, year, value } of rows) {
    const key = [cell('MEASURE'), region, ...dimensions.map((name) => cell(name))].join('|');
    if (!map.has(key)) {
      map.set(key, new Map());
    }
    map.get(key).set(year, value);
  }
  return {
    flow,
    has: (...parts) => map.has(parts.join('|')),
    get: (...parts) => map.get(parts.join('|')),
  };
}

function assertRegions(parsed, measures, { world }) {
  for (const { cell, region } of parsed.rows) {
    if (!measures.includes(cell('MEASURE'))) {
      continue;
    }
    if (!REGION_CODES.includes(region) && !(world && region === OECD_WORLD_CODE)) {
      throw new Error(`${parsed.flow.id}: the region "${region}" is not one of the 15 regions`);
    }
  }
}

/** The values of a series over exactly `years`, or throws naming the dataflow, series and year. */
function seriesOf(index, label, years, ...parts) {
  const byYear = index.get(...parts);
  if (!byYear) {
    throw new Error(`${index.flow.id} ${label}: the series is missing`);
  }
  const expected = range(years);
  for (const year of expected) {
    if (!byYear.has(year)) {
      throw new Error(`${index.flow.id} ${label} ${year}: the series is not contiguous`);
    }
  }
  const extra = [...byYear.keys()].find((year) => !expected.includes(year));
  if (extra !== undefined) {
    throw new Error(
      `${index.flow.id} ${label} ${extra}: the series is outside ${years[0]} to ${years[1]}`,
    );
  }
  return expected.map((year) => byYear.get(year));
}

function sumSeries(lists) {
  return lists[0].map((_, position) => lists.reduce((sum, list) => sum + list[position], 0));
}

/** Throws naming the dataflow and the year when `parts` differ from `world` by over 0.5%. */
function assertAgreement(flowId, label, years, parts, world) {
  const total = sumSeries(parts);
  const first = years[0];
  total.forEach((value, position) => {
    const reference = world[position];
    if (Math.abs(value - reference) > Math.abs(reference) * WORLD_TOLERANCE) {
      throw new Error(
        `${flowId} ${label} ${first + position}: the regions add up to ${round(value)}, not the ` +
          `OECD's own World value ${round(reference)}`,
      );
    }
  });
}

const rounded = (list) => list.map(round);

function plasticsUse(use) {
  const index = indexRows(use, ['PLASTIC_APP', 'PLASTIC_TYPE']);
  const id = use.flow.id;
  assertRegions(use, ['PU_REGION'], { world: false });

  const world = (type) =>
    seriesOf(index, `World ${type}`, USE_YEARS, 'PU_TYPE', OECD_WORLD_CODE, '_Z', type);
  const total = world('TOTAL');
  const primary = world('PRIMARY');
  const secondary = world('SECONDARY');

  const regional = REGION_CODES.map((code) =>
    seriesOf(index, code, USE_YEARS, 'PU_REGION', code, '_Z', '_Z'),
  );
  assertAgreement(id, 'use by region', USE_YEARS, regional, total);
  assertAgreement(id, 'primary plus secondary', USE_YEARS, [primary, secondary], total);

  const applications = PLASTIC_APPLICATIONS.map(({ code, id: appId }) => ({
    id: appId,
    values: rounded(
      seriesOf(index, `application ${code}`, USE_YEARS, 'PU_APP', OECD_WORLD_CODE, code, '_Z'),
    ),
  }));
  const appTotal = seriesOf(
    index,
    'application TOTAL',
    USE_YEARS,
    'PU_APP',
    OECD_WORLD_CODE,
    'TOTAL',
    '_Z',
  );
  assertAgreement(
    id,
    'applications',
    USE_YEARS,
    applications.map(({ values }) => values),
    appTotal,
  );

  return {
    startYear: USE_YEARS[0],
    endYear: USE_YEARS[1],
    use: rounded(total),
    primary: rounded(primary),
    secondary: rounded(secondary),
    applications,
  };
}

function waste(parsed) {
  const index = indexRows(parsed, ['PLASTIC_END_LIFE', 'PLASTIC_RECYCLING']);
  const id = parsed.flow.id;
  assertRegions(parsed, ['PW_EL_REGION'], { world: false });
  const codes = PLASTIC_FATE_CODES;
  const regions = REGION_CODES.map((code) => {
    const fate = (fateCode) =>
      seriesOf(index, `${code} ${fateCode}`, WASTE_YEARS, 'PW_EL_REGION', code, fateCode, '_Z');
    const required = Object.fromEntries(
      [codes.recycled, codes.landfilled, codes.mismanaged, codes.total].map((c) => [c, fate(c)]),
    );
    // A fate the OECD does not list for a region and year is not an observation of zero, but the
    // listed fates must then add up to the total, which makes it zero (Other Africa has no
    // incineration before 2019).
    const optional = (fateCode) =>
      index.has('PW_EL_REGION', code, fateCode, '_Z')
        ? range(WASTE_YEARS).map(
            (year) => index.get('PW_EL_REGION', code, fateCode, '_Z').get(year) ?? 0,
          )
        : range(WASTE_YEARS).map(() => 0);
    const incinerated = optional(codes.incinerated);
    const littered = optional(codes.littered);

    range(WASTE_YEARS).forEach((year, position) => {
      const sum =
        required[codes.recycled][position] +
        required[codes.landfilled][position] +
        required[codes.mismanaged][position] +
        incinerated[position] +
        littered[position];
      const total = required[codes.total][position];
      if (Math.abs(sum - total) > FATE_TOLERANCE_MT) {
        throw new Error(
          `${id} ${code} ${year}: the fates add up to ${round(sum)}, not the OECD total ${round(total)}`,
        );
      }
    });

    return {
      code,
      recycled: required[codes.recycled],
      incinerated,
      landfilled: required[codes.landfilled],
      // Littered waste is part of what the OECD's projections call mismanaged.
      mismanaged: required[codes.mismanaged].map((value, position) => value + littered[position]),
    };
  });

  const fates = ['recycled', 'incinerated', 'landfilled', 'mismanaged'];
  const worldRegion = Object.fromEntries(
    fates.map((fate) => [fate, rounded(sumSeries(regions.map((region) => region[fate])))]),
  );

  return {
    startYear: WASTE_YEARS[0],
    endYear: WASTE_YEARS[1],
    regions: [
      { id: WORLD_ID, ...worldRegion },
      ...regions.map(({ code, ...series }) => ({
        id: code,
        ...Object.fromEntries(fates.map((fate) => [fate, rounded(series[fate])])),
      })),
    ],
  };
}

const AQUATIC = {
  toWater: 'PLAS_LEAKAGE_FROM_MIS_W_AND_L',
  toOcean: 'TRANSPORT_TO_OCEANS',
  riversStock: 'ACCUMULATED_STOCK_IN_RIVERS',
  oceanStock: 'ACCUMULATED_STOCK_IN_OCEANS',
};

function aquatic(parsed) {
  const index = indexRows(parsed, ['PLASTIC_WATER', 'MISMANAGED_LITTERED_PLASTIC']);
  assertRegions(parsed, ['PL_AQ_O', 'PL_MLW'], { world: false });
  const regions = REGION_CODES.map((code) => ({
    code,
    ...Object.fromEntries(
      Object.entries(AQUATIC).map(([field, water]) => [
        field,
        seriesOf(index, `${code} ${water}`, WASTE_YEARS, 'PL_AQ_O', code, water, '_Z'),
      ]),
    ),
  }));
  const fields = Object.keys(AQUATIC);

  return {
    startYear: WASTE_YEARS[0],
    endYear: WASTE_YEARS[1],
    regions: [
      {
        id: WORLD_ID,
        ...Object.fromEntries(
          fields.map((field) => [
            field,
            rounded(sumSeries(regions.map((region) => region[field]))),
          ]),
        ),
      },
      ...regions.map(({ code, ...series }) => ({
        id: code,
        ...Object.fromEntries(fields.map((field) => [field, rounded(series[field])])),
      })),
    ],
  };
}

function projections({ use, waste: wasteFlow, leakage }) {
  const useIndex = indexRows(use, ['PLASTIC_POLYMER', 'PLASTIC_APP', 'PLASTIC_TYPE', 'SCENARIO']);
  const wasteIndex = indexRows(wasteFlow, ['PLASTIC_END_LIFE', 'SCENARIO']);
  const leakageIndex = indexRows(leakage, ['PLASTIC_CATEGORY', 'PLASTIC_WATER', 'SCENARIO']);
  assertRegions(use, ['PU_REGION_PROJECTION'], { world: false });
  assertRegions(wasteFlow, ['PW_EL_REGION_PROJECTION'], { world: false });
  assertRegions(leakage, ['PL_REGION_PROJECTION', 'PL_AQ_O_REG_PROJ'], { world: false });

  const world = OECD_WORLD_CODE;
  const baseline = PLASTIC_SCENARIOS[0].code;

  const scenarios = PLASTIC_SCENARIOS.map(({ code, id }) => {
    const label = (name) => `${id} ${name}`;
    const useTotal = seriesOf(
      useIndex,
      label('use'),
      OUTLOOK_YEARS,
      'PU_TYPE_PROJECTION',
      world,
      '_Z',
      '_Z',
      'TOTAL',
      code,
    );
    const wasteTotal = seriesOf(
      wasteIndex,
      label('waste'),
      OUTLOOK_YEARS,
      'PW_EL_PROJECTION',
      world,
      'TOTAL',
      code,
    );
    const leakageOf = (category) =>
      seriesOf(
        leakageIndex,
        label(`leakage ${category}`),
        OUTLOOK_YEARS,
        'PL_PROJECTION',
        world,
        category,
        '_Z',
        code,
      );
    const stock = seriesOf(
      leakageIndex,
      label('ocean stock'),
      OUTLOOK_YEARS,
      'PL_AQ_O_PROJECTION',
      world,
      '_Z',
      'ACCUMULATED_STOCK_IN_OCEANS',
      code,
    );
    const fates = ['REC', 'INC', 'LAN', 'MIS'].map((fate) =>
      seriesOf(
        wasteIndex,
        label(`waste ${fate}`),
        OUTLOOK_YEARS,
        'PW_EL_PROJECTION',
        world,
        fate,
        code,
      ),
    );
    sumSeries(fates).forEach((sum, position) => {
      if (Math.abs(sum - wasteTotal[position]) > FATE_TOLERANCE_MT) {
        throw new Error(
          `${wasteFlow.flow.id} ${label('waste')} ${OUTLOOK_YEARS[0] + position}: the fates add up ` +
            `to ${round(sum)}, not the OECD total ${round(wasteTotal[position])}`,
        );
      }
    });

    return {
      code,
      id,
      waste: wasteTotal,
      leakage: leakageOf('TOTAL'),
      leakageMacro: leakageOf('MACROPLASTICS'),
      leakageMicro: leakageOf('MICROPLASTICS'),
      oceanStock: stock,
      use: useTotal,
    };
  });

  // The regional projections exist for the Baseline only: they must agree with its World row.
  const [first] = scenarios;
  const regional = (index, measure, ...rest) =>
    REGION_CODES.map((code) =>
      seriesOf(index, `${code} ${measure}`, OUTLOOK_YEARS, measure, code, ...rest),
    );
  assertAgreement(
    use.flow.id,
    'baseline use by region',
    OUTLOOK_YEARS,
    regional(useIndex, 'PU_REGION_PROJECTION', '_Z', '_Z', '_Z', baseline),
    first.use,
  );
  assertAgreement(
    wasteFlow.flow.id,
    'baseline waste by region',
    OUTLOOK_YEARS,
    regional(wasteIndex, 'PW_EL_REGION_PROJECTION', 'TOTAL', baseline),
    first.waste,
  );
  assertAgreement(
    leakage.flow.id,
    'baseline leakage by region',
    OUTLOOK_YEARS,
    regional(leakageIndex, 'PL_REGION_PROJECTION', 'TOTAL', '_Z', baseline),
    first.leakage,
  );

  const environment = REGION_CODES.map((code) => {
    const at2019 = (category) =>
      seriesOf(
        leakageIndex,
        `${code} ${category}`,
        OUTLOOK_YEARS,
        'PL_REGION_PROJECTION',
        code,
        category,
        '_Z',
        baseline,
      )[0];
    return { code, macro: at2019('MACROPLASTICS'), micro: at2019('MICROPLASTICS') };
  });

  return {
    outlook: {
      startYear: OUTLOOK_YEARS[0],
      endYear: OUTLOOK_YEARS[1],
      scenarios: scenarios.map(({ code: _code, ...series }) => ({
        id: series.id,
        waste: rounded(series.waste),
        leakage: rounded(series.leakage),
        leakageMacro: rounded(series.leakageMacro),
        leakageMicro: rounded(series.leakageMicro),
        oceanStock: rounded(series.oceanStock),
        use: rounded(series.use),
      })),
    },
    environment: [
      {
        id: WORLD_ID,
        macro: round(environment.reduce((sum, { macro }) => sum + macro, 0)),
        micro: round(environment.reduce((sum, { micro }) => sum + micro, 0)),
      },
      ...environment.map(({ code, macro, micro }) => ({
        id: code,
        macro: round(macro),
        micro: round(micro),
      })),
    ],
  };
}

/**
 * Builds the bundled dataset from the downloads of the six dataflows.
 *
 * `files` maps a dataflow key (`use`, `waste`, `leakage`, `useProjection`, `wasteProjection`,
 * `leakageProjection`) to its CSV text; `lastModified` optionally maps a key to the `last-modified`
 * day of its download (the identity's value by default).
 */
export function buildPlasticDataset({ files, retrieved, lastModified = {} }) {
  const parsed = Object.fromEntries(
    PLASTIC_DATAFLOWS.map((flow) => [flow.key, parseFlow(flow, files[flow.key])]),
  );

  const aquaticSeries = aquatic(parsed.leakage);
  const { outlook, environment } = projections({
    use: parsed.useProjection,
    waste: parsed.wasteProjection,
    leakage: parsed.leakageProjection,
  });
  const sources = PLASTIC_DATAFLOWS.map(({ key, id, version, lastModified: recorded }) => ({
    key,
    id,
    version,
    lastModified: lastModified[key] ?? recorded,
    contentHash: parsed[key].hash,
  }));

  return {
    lastUpdated: sources
      .map((source) => source.lastModified)
      .sort()
      .at(-1),
    retrieved,
    sources,
    plasticsUse: plasticsUse(parsed.use),
    waste: waste(parsed.waste),
    leakage: {
      ...aquaticSeries,
      environment: { year: OUTLOOK_YEARS[0], regions: environment },
    },
    outlook,
  };
}
