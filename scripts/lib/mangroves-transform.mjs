/**
 * Pure transform of the Mangrove Atlas widget answers into the bundled mangroves dataset. No file
 * or network access, so Jest can import it; `scripts/generate-mangroves-data.mjs` wraps it with the
 * requests and the output file.
 */

import { EXTENT_INDICATOR, MANGROVES_SOURCE } from './mangroves-source.mjs';

const WORLD_CODE = 'OWID_WRL';
const WORLD_NAME = 'World';

/** The World extent of the latest year must be in this range, in km2 (order-of-magnitude guard). */
export const WORLD_EXTENT_RANGE = { min: 100_000, max: 200_000 };

/** Largest accepted gap between a year's net change and the change of the extent, in km2. */
export const NET_VS_EXTENT_TOLERANCE_KM2 = 0.05;

/**
 * Largest accepted gap between `gain - loss` and the net change, in km2. The real World series is
 * off by 98 km2 in 1986 and by 0.06 km2 in 2023: the gain and loss of such a year are left out
 * (`null`), never corrected, because the net change matches the extent.
 */
export const GAIN_LOSS_TOLERANCE_KM2 = 0.1;
export const MAX_INCONSISTENT_YEARS = 3;

/** The sum of the country extents may exceed the World by this share at most. */
export const COUNTRY_SUM_TOLERANCE = 0.01;

const DECIMALS = 2;

function round(value) {
  const factor = 10 ** DECIMALS;
  // `+ 0` turns a rounded -0 into 0.
  return Math.round(value * factor) / factor + 0;
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function dataArray(body, where) {
  if (!isRecord(body) || !Array.isArray(body.data) || !body.data.every(isRecord)) {
    throw new Error(`${where}: the answer has no data array of objects`);
  }
  return body.data;
}

function assertContiguous(years, where) {
  years.forEach((year, index) => {
    if (!Number.isInteger(year)) {
      throw new TypeError(`${where}: year ${String(year)} is not an integer`);
    }
    if (index > 0 && year !== years[index - 1] + 1) {
      throw new Error(
        `${where}: years must be unique, ascending and contiguous, ${years[index - 1]} is followed by ${year}`,
      );
    }
  });
}

/** Reads `/locations`: `{ iso, name, id }` of every `country`, never the UUID. */
export function parseLocations(body) {
  const countries = [];
  const seen = new Set();
  for (const entry of dataArray(body, '/locations')) {
    if (entry.location_type !== 'country') continue;
    const { iso, id, name } = entry;
    if (typeof iso !== 'string' || !/^[A-Z]{3}$/.test(iso)) {
      throw new Error('/locations: a country has no ISO code');
    }
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error(`/locations: ${iso} has no numeric id`);
    }
    if (typeof name !== 'string' || name.trim() === '') {
      throw new Error(`/locations: ${iso} has no name`);
    }
    if (seen.has(iso)) {
      throw new Error(`/locations: ${iso} appears twice`);
    }
    seen.add(iso);
    countries.push({ iso, id, name: name.trim() });
  }
  if (countries.length === 0) {
    throw new Error('/locations lists no country');
  }
  return countries;
}

/** Extent rows of a `habitat_extent` answer, `null` when the location has none. */
function parseExtent(body, where) {
  const rows = dataArray(body, `${where} habitat_extent`).filter(
    (row) => row.indicator === EXTENT_INDICATOR,
  );
  if (rows.length === 0) return null;
  const sorted = rows.map(({ year, value }) => ({ year, value })).sort((a, b) => a.year - b.year);
  assertContiguous(
    sorted.map(({ year }) => year),
    `${where} habitat_extent`,
  );
  const extent = sorted.map(({ value }) => {
    if (!isFiniteNumber(value) || value < 0) {
      throw new TypeError(
        `${where} habitat_extent: an extent is not a finite, non-negative number`,
      );
    }
    return value;
  });
  return { startYear: sorted[0].year, extent };
}

function parseNetChange(body, where) {
  const rows = dataArray(body, `${where} net_change`);
  if (rows.length === 0) {
    throw new Error(`${where} net_change has no rows`);
  }
  assertContiguous(
    rows.map(({ year }) => year),
    `${where} net_change`,
  );
  const net = [];
  const gain = [];
  const loss = [];
  for (const row of rows) {
    if (!isFiniteNumber(row.net_change) || !isFiniteNumber(row.gain) || !isFiniteNumber(row.loss)) {
      throw new TypeError(`${where} net_change ${row.year}: a value is not a finite number`);
    }
    if (row.gain < 0 || row.loss < 0) {
      throw new RangeError(`${where} net_change ${row.year}: gain or loss is negative`);
    }
    net.push(row.net_change);
    gain.push(row.gain);
    loss.push(row.loss);
  }
  return { startYear: rows[0].year, net, gain, loss };
}

/**
 * The World's restorable area, or `null` when the answer holds none. A present answer with a
 * non-finite or negative number, or without a year, throws.
 */
export function parseRestoration(body) {
  if (!isRecord(body) || !isRecord(body.data) || Object.keys(body.data).length === 0) {
    return null;
  }
  const { restorable_area, restorable_area_perc, restoration_potential_score } = body.data;
  const years = isRecord(body.metadata) ? body.metadata.year : undefined;
  const year = Array.isArray(years) ? years[0] : undefined;
  for (const value of [restorable_area, restorable_area_perc, restoration_potential_score]) {
    if (!isFiniteNumber(value) || value < 0) {
      throw new TypeError(
        'World restoration-potential: a value is not a finite, non-negative number',
      );
    }
  }
  if (!Number.isInteger(year)) {
    throw new TypeError('World restoration-potential has no year');
  }
  return {
    year,
    restorableHectares: round(restorable_area),
    restorablePercent: round(restorable_area_perc),
    potentialScore: round(restoration_potential_score),
  };
}

/**
 * Combines the two series of one entity and checks they tell the same story: the same years from
 * 1985, gain and loss of 0 in the first year, and a net change equal to the change of the extent
 * year by year (the net change is authoritative). A year whose `gain - loss` differs from the net
 * change has `null` gain and loss; more than {@link MAX_INCONSISTENT_YEARS} such years throw.
 * Returns `null` for a location with no extent rows (no mangroves).
 */
function buildSeries(extentBody, netBody, where) {
  const extent = parseExtent(extentBody, where);
  if (extent === null) return null;
  const change = parseNetChange(netBody, where);

  if (extent.startYear !== MANGROVES_SOURCE.startYear) {
    throw new Error(`${where}: the series starts in ${extent.startYear}, not 1985`);
  }
  if (extent.startYear !== change.startYear || extent.extent.length !== change.net.length) {
    throw new Error(`${where}: the extent and the net change cover different years`);
  }
  if (change.gain[0] !== 0 || change.loss[0] !== 0 || change.net[0] !== 0) {
    throw new Error(`${where}: the gain, loss and net change of the first year are not 0`);
  }

  extent.extent.forEach((value, index) => {
    if (index === 0) return;
    const delta = value - extent.extent[index - 1];
    if (Math.abs(delta - change.net[index]) > NET_VS_EXTENT_TOLERANCE_KM2) {
      throw new Error(
        `${where} ${extent.startYear + index}: the net change ${change.net[index]} is not the change of the extent ${delta}`,
      );
    }
  });

  const gain = [...change.gain];
  const loss = [...change.loss];
  const nulledYears = [];
  change.net.forEach((net, index) => {
    if (Math.abs(change.gain[index] - change.loss[index] - net) > GAIN_LOSS_TOLERANCE_KM2) {
      gain[index] = null;
      loss[index] = null;
      nulledYears.push(extent.startYear + index);
    }
  });
  if (nulledYears.length > MAX_INCONSISTENT_YEARS) {
    throw new Error(
      `${where}: gain minus loss differs from the net change in ${nulledYears.length} years`,
    );
  }
  return { startYear: extent.startYear, extent: extent.extent, gain, loss, nulledYears };
}

function assertWorld(world) {
  const latest = world.extent.at(-1);
  if (latest < WORLD_EXTENT_RANGE.min || latest > WORLD_EXTENT_RANGE.max) {
    throw new RangeError(`World extent ${latest} km2 is outside the expected range`);
  }
}

/** The countries lie inside the World: in no year may their extents add up to more than it by 1%. */
function assertCountrySums(world, countries) {
  world.extent.forEach((worldExtent, index) => {
    const sum = countries.reduce((total, { series }) => total + (series.extent[index] ?? 0), 0);
    if (sum > worldExtent * (1 + COUNTRY_SUM_TOLERANCE)) {
      throw new RangeError(
        `${world.startYear + index}: the country extents add up to ${sum} km2, more than the World extent ${worldExtent} km2`,
      );
    }
  });
}

function toEntity(code, iso2, name, series) {
  return {
    code,
    iso2,
    name,
    extent: series.extent.map(round),
    gain: series.gain.map((value) => (value === null ? null : round(value))),
    loss: series.loss.map((value) => (value === null ? null : round(value))),
  };
}

/**
 * Builds the bundled dataset.
 *
 * - `world`: `{ extent, netChange, restoration }`, the three widget answers of the World.
 * - `countries`: `{ iso, name, extent, netChange }` per country of `/locations`; a country whose
 *   extent answer has no row has no mangroves and is left out.
 * - `crosswalk`: `Map` ISO 3166-1 alpha-3 to alpha-2; a code that is not in it throws.
 * - `retrieved`: `YYYY-MM-DD`, an argument and never the clock, so the output is reproducible.
 *
 * Returns the dataset and the years nulled per entity (for the generator's report).
 */
export function buildMangrovesDataset({ world, countries, crosswalk, retrieved }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('retrieved must be YYYY-MM-DD');
  }
  const worldSeries = buildSeries(world.extent, world.netChange, 'World');
  if (worldSeries === null) {
    throw new Error('World has no extent rows');
  }
  assertWorld(worldSeries);

  const built = [];
  for (const country of countries) {
    const series = buildSeries(country.extent, country.netChange, country.iso);
    if (series === null) continue;
    if (!crosswalk.has(country.iso)) {
      throw new Error(`${country.iso} is not in the country code allowlist`);
    }
    if (
      series.startYear !== worldSeries.startYear ||
      series.extent.length !== worldSeries.extent.length
    ) {
      throw new Error(`${country.iso}: the series covers other years than the World`);
    }
    built.push({ ...country, series });
  }
  assertCountrySums(worldSeries, built);

  built.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const entities = [
    toEntity(WORLD_CODE, null, WORLD_NAME, worldSeries),
    ...built.map(({ iso, name, series }) => toEntity(iso, crosswalk.get(iso), name, series)),
  ];
  const nulledYears = Object.fromEntries(
    [{ code: WORLD_CODE, series: worldSeries }, ...built.map((c) => ({ code: c.iso, ...c }))]
      .filter(({ series }) => series.nulledYears.length > 0)
      .map(({ code, series }) => [code, series.nulledYears]),
  );

  return {
    dataset: {
      version: MANGROVES_SOURCE.version,
      retrieved,
      startYear: worldSeries.startYear,
      endYear: worldSeries.startYear + worldSeries.extent.length - 1,
      entities,
      restoration: parseRestoration(world.restoration),
    },
    nulledYears,
  };
}
