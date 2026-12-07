/**
 * Pure transform of the GFW Data API rows (Potapov et al. net tree cover change 2000 to 2020) into
 * the bundled tree cover change dataset. No file or network access, so Jest can import it;
 * `scripts/generate-reforestation-data.mjs` wraps it with the request and the output file.
 */

import {
  EXPECTED_GLOBAL_GAIN_HA,
  EXPECTED_GLOBAL_NET_HA,
  EXPECTED_NET_GAIN_COUNTRIES,
  FIELDS,
  GLOBAL_TOLERANCE,
  MAX_GLOBAL_NET_HA,
  MIN_BASELINE_HA,
  NET_TOLERANCE,
  REFORESTATION_SOURCE,
} from './reforestation-source.mjs';

const DEFAULT_EXPECTATIONS = {
  globalGain: EXPECTED_GLOBAL_GAIN_HA,
  globalNet: EXPECTED_GLOBAL_NET_HA,
  maxGlobalNet: MAX_GLOBAL_NET_HA,
  tolerance: GLOBAL_TOLERANCE,
  netGainCountries: EXPECTED_NET_GAIN_COUNTRIES,
};

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A number, or a numeric string, as a finite number; anything else throws naming the country. */
function finiteNumber(row, field, where) {
  const raw = row[field];
  const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${where}: ${field} "${String(raw)}" is not a finite number`);
  }
  return value;
}

function isBlank(value) {
  return value === null || value === undefined || value === '';
}

/** A row of the query as `{ code, name, extent, gain, loss, net, subnational }`, or throws. */
function readRow(row, position) {
  if (!isRecord(row)) {
    throw new TypeError(`Row ${position} is not an object`);
  }
  const code = row[FIELDS.code];
  const name = row[FIELDS.name];
  if (typeof code !== 'string' || code.trim() === '' || typeof name !== 'string' || !name.trim()) {
    throw new TypeError(`Row ${position} has no country code or name`);
  }
  const where = `${code}`;
  return {
    code: code.trim(),
    name: name.trim(),
    subnational: !isBlank(row[FIELDS.subnational]),
    extent: finiteNumber(row, FIELDS.extent, where),
    gain: finiteNumber(row, FIELDS.gain, where),
    loss: finiteNumber(row, FIELDS.loss, where),
    net: finiteNumber(row, FIELDS.net, where),
  };
}

/**
 * One value per country: its own row (the one without a subnational code) when the dataset has it,
 * else the sum of its subnational rows. Two own rows for one country throw.
 */
function selectCountries(rows) {
  const byCode = new Map();
  rows.forEach((row, index) => {
    const entry = readRow(row, index);
    const group = byCode.get(entry.code) ?? { own: [], parts: [] };
    group[entry.subnational ? 'parts' : 'own'].push(entry);
    byCode.set(entry.code, group);
  });

  return [...byCode.values()].map(({ own, parts }) => {
    if (own.length > 1) {
      throw new Error(`${own[0].code} has ${own.length} country rows, expected one`);
    }
    if (own.length === 1) return own[0];
    const total = { ...parts[0] };
    for (const part of parts.slice(1)) {
      total.extent += part.extent;
      total.gain += part.gain;
      total.loss += part.loss;
      total.net += part.net;
    }
    return total;
  });
}

/** Countries with at least `MIN_BASELINE_HA` of tree extent in 2000 and a positive net change. */
export function countNetGainCountries(countries) {
  return countries.filter(({ extent2000, net }) => extent2000 >= MIN_BASELINE_HA && net > 0).length;
}

function assertNetConsistent({ code, gain, loss, net }) {
  const allowed = Math.max(NET_TOLERANCE * Math.max(gain, loss), 1);
  if (Math.abs(net - (gain - loss)) > allowed) {
    throw new RangeError(
      `${code}: the net change ${net} is not gain minus loss ${gain - loss} (more than ${NET_TOLERANCE * 100}% apart)`,
    );
  }
}

function assertWithin(name, value, expected, tolerance) {
  if (Math.abs(value - expected) > Math.abs(expected) * tolerance) {
    throw new RangeError(
      `The global ${name} ${Math.round(value)} ha is not within ${tolerance * 100}% of ${expected} ha`,
    );
  }
}

/**
 * Builds the bundled dataset.
 *
 * - `rows`: the rows of the query (`gid_0`, `name_0`, `gid_1`, `extent_00`, `gain`, `loss`, `net`).
 * - `crosswalk`: `Map` ISO 3166-1 alpha-3 to alpha-2. A code that is not in it (a disputed area, a
 *   territory without an ISO code) is left out of `countries` and listed in `dropped`, but its values
 *   still count in the global totals.
 * - `retrieved`: `YYYY-MM-DD`, an argument and never the clock, so the output is reproducible.
 * - `expectations`: the global totals and the net-gain count to check; the recorded ones by default.
 */
export function buildTreeCoverChangeDataset({
  rows,
  crosswalk,
  retrieved,
  expectations = DEFAULT_EXPECTATIONS,
}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
    throw new Error('retrieved must be YYYY-MM-DD');
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('The query returned no rows');
  }

  const selected = selectCountries(rows);
  for (const country of selected) assertNetConsistent(country);

  const globalGain = selected.reduce((total, { gain }) => total + gain, 0);
  const globalLoss = selected.reduce((total, { loss }) => total + loss, 0);
  const globalNet = selected.reduce((total, { net }) => total + net, 0);
  assertWithin('gain', globalGain, expectations.globalGain, expectations.tolerance);
  if (globalNet >= expectations.maxGlobalNet) {
    throw new RangeError(
      `The global net change ${Math.round(globalNet)} ha is not below ${expectations.maxGlobalNet} ha`,
    );
  }
  assertWithin('net change', globalNet, expectations.globalNet, expectations.tolerance);

  const dropped = selected.filter(({ code }) => !crosswalk.has(code)).map(({ code }) => code);
  const countries = selected
    .filter(({ code }) => crosswalk.has(code))
    .map(({ code, name, extent, gain, loss, net }) => ({
      code,
      name,
      extent2000: Math.round(extent),
      gain: Math.round(gain),
      loss: Math.round(loss),
      net: Math.round(net),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en') || a.code.localeCompare(b.code));

  const netGainCountries = countNetGainCountries(countries);
  if (netGainCountries !== expectations.netGainCountries) {
    throw new RangeError(
      `${netGainCountries} countries have a net gain (at least ${MIN_BASELINE_HA} ha of tree extent in 2000 and a positive net change), the recorded count is ${expectations.netGainCountries}: review it`,
    );
  }

  return {
    dataset: {
      dataset: {
        name: REFORESTATION_SOURCE.dataset,
        version: REFORESTATION_SOURCE.version,
      },
      retrieved,
      startYear: REFORESTATION_SOURCE.startYear,
      endYear: REFORESTATION_SOURCE.endYear,
      unit: REFORESTATION_SOURCE.unit,
      countries,
      globalGain: Math.round(globalGain),
      globalLoss: Math.round(globalLoss),
      globalNet: Math.round(globalNet),
      netGainCountries,
    },
    dropped,
  };
}
