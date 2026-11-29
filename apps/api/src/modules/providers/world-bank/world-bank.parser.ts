import {
  ISO3_TO_ISO2,
  KOSOVO_ENTITY_CODE,
  THREATENED_GROUP_IDS,
  type ThreatenedGroupId,
} from '@eco-metrics/shared';

import { ProviderDataError } from '../../../common/errors/provider-error';

import { THREATENED_SPECIES_YEAR, WORLD_BANK_KOSOVO_CODE } from './world-bank.constants';

/** The values of one indicator for the countries that have a row, keyed by entity code. */
export interface WorldBankIndicator {
  /** ISO 8601 timestamp of `meta.lastupdated`. */
  lastUpdated: string;
  countries: Map<string, { name: string; value: number | null }>;
}

/** One country with a reported count (or `null`) per group. */
export interface WorldBankCountry extends Record<ThreatenedGroupId, number | null> {
  code: string;
  name: string;
}

export interface WorldBankThreatenedSpecies {
  year: number;
  /** In no particular order. */
  countries: WorldBankCountry[];
  /** The latest `meta.lastupdated` of the four indicators. */
  lastUpdated: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The entity code of a country row, or `undefined` for an aggregate (region, income group, world). */
function entityCodeOf(iso3: string): string | undefined {
  if (iso3 === WORLD_BANK_KOSOVO_CODE) {
    return KOSOVO_ENTITY_CODE;
  }
  return Object.hasOwn(ISO3_TO_ISO2, iso3) ? iso3 : undefined;
}

function parseLastUpdated(meta: unknown, where: string): string {
  const raw = isRecord(meta) ? meta.lastupdated : undefined;
  const time = typeof raw === 'string' ? Date.parse(raw) : Number.NaN;
  if (!Number.isFinite(time)) {
    throw new ProviderDataError(`World Bank ${where} response has no valid "lastupdated"`);
  }
  return new Date(time).toISOString();
}

/**
 * Parses one indicator response (`[meta, rows]`) of the requested year. Only countries are kept:
 * a row is a country when its ISO alpha-3 code is in the shared crosswalk or is `XKX`, which maps
 * to the entity code `OWID_KOS`. A `null` value stays `null`. Throws `ProviderDataError` on a
 * response of another shape, a row of another year or a value that is neither a finite
 * non-negative number nor `null`. `where` names the indicator in the messages.
 */
export function parseWorldBankIndicator(json: unknown, where: string): WorldBankIndicator {
  if (!Array.isArray(json) || json.length !== 2 || !Array.isArray(json[1])) {
    throw new ProviderDataError(`World Bank ${where} response is not a [meta, rows] pair`);
  }

  const lastUpdated = parseLastUpdated(json[0], where);
  const countries: WorldBankIndicator['countries'] = new Map();

  for (const row of json[1] as unknown[]) {
    if (!isRecord(row)) {
      throw new ProviderDataError(`World Bank ${where} response has a row that is not an object`);
    }

    const { countryiso3code, country, date, value } = row;
    if (date !== String(THREATENED_SPECIES_YEAR)) {
      throw new ProviderDataError(
        `World Bank ${where} response has a row for "${String(date)}", expected "${THREATENED_SPECIES_YEAR}"`,
      );
    }
    if (value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
      throw new ProviderDataError(
        `World Bank ${where} response has a value that is not a non-negative number or null`,
      );
    }

    const code = typeof countryiso3code === 'string' ? entityCodeOf(countryiso3code) : undefined;
    const name = isRecord(country) ? country.value : undefined;
    if (code === undefined) {
      continue;
    }
    if (typeof name !== 'string' || name === '') {
      throw new ProviderDataError(`World Bank ${where} response has a country with no name`);
    }
    countries.set(code, { name, value });
  }

  return { lastUpdated, countries };
}

/**
 * Joins the four indicators by country. A country with a value in no group is dropped; a group a
 * country has no value for is `null` (never zero). Throws `ProviderDataError` when no country has a
 * value at all.
 */
export function combineWorldBankIndicators(
  indicators: Record<ThreatenedGroupId, WorldBankIndicator>,
): WorldBankThreatenedSpecies {
  const names = new Map<string, string>();
  for (const group of THREATENED_GROUP_IDS) {
    for (const [code, { name }] of indicators[group].countries) {
      if (!names.has(code)) {
        names.set(code, name);
      }
    }
  }

  const countries: WorldBankCountry[] = [];
  for (const [code, name] of names) {
    const country = { code, name } as WorldBankCountry;
    for (const group of THREATENED_GROUP_IDS) {
      country[group] = indicators[group].countries.get(code)?.value ?? null;
    }
    if (THREATENED_GROUP_IDS.some((group) => country[group] !== null)) {
      countries.push(country);
    }
  }

  if (countries.length === 0) {
    throw new ProviderDataError('World Bank responses have no country with a value');
  }

  const lastUpdated = THREATENED_GROUP_IDS.map((group) => indicators[group].lastUpdated).sort()[
    THREATENED_GROUP_IDS.length - 1
  ];

  return { year: THREATENED_SPECIES_YEAR, countries, lastUpdated };
}
