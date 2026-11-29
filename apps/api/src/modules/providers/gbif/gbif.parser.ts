import { IUCN_CATEGORY_CODES, type IucnCategoryCounts } from '@eco-metrics/shared';

import { ProviderDataError } from '../../../common/errors/provider-error';

import { GBIF_EXPECTED_LICENSE, GBIF_STATUS_CODES } from './gbif.constants';

/**
 * Largest share of a response's species that may carry no Red List category. The checklist lists a
 * few (115 of 175,909 on 28 Nov 2026, at most 0.13% in any group); more means a missing status.
 */
const MAX_UNCATEGORISED_SHARE = 0.01;

/** The metadata of the checklist dataset the counts come from. */
export interface GbifDataset {
  title: string;
  /** DOI without a resolver prefix. */
  doi: string;
  /** ISO 8601 date (`YYYY-MM-DD`) of the release. */
  publishedAt: string;
  /** ISO 8601 timestamp of the last modification of the dataset record. */
  modified: string;
}

/** The species matching a query and their split by Red List category. */
export interface GbifThreatCounts {
  /**
   * Species matching the query. It can exceed the sum of `counts` by the few species the
   * checklist lists without a Red List category.
   */
  total: number;
  counts: IucnCategoryCounts;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function requireString(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== 'string' || value === '') {
    throw new ProviderDataError(`GBIF dataset record has no "${field}"`);
  }
  return value;
}

function toIsoTimestamp(raw: string, field: string): string {
  const time = Date.parse(raw);
  if (!Number.isFinite(time)) {
    throw new ProviderDataError(`GBIF dataset record "${field}" "${raw}" is not a date`);
  }
  return new Date(time).toISOString();
}

/**
 * Parses the dataset record. The license must be exactly the Creative Commons Attribution 4.0
 * one: anything else is a `ProviderDataError`, so no figure is served under a license that was
 * not reviewed.
 */
export function parseGbifDataset(json: unknown): GbifDataset {
  if (!isRecord(json)) {
    throw new ProviderDataError('GBIF dataset record is not an object');
  }

  const license = json.license;
  if (license !== GBIF_EXPECTED_LICENSE) {
    throw new ProviderDataError(
      `GBIF dataset license is "${String(license)}", expected "${GBIF_EXPECTED_LICENSE}"`,
    );
  }

  return {
    title: requireString(json, 'title'),
    doi: requireString(json, 'doi'),
    publishedAt: toIsoTimestamp(requireString(json, 'pubDate'), 'pubDate').slice(0, 10),
    modified: toIsoTimestamp(requireString(json, 'modified'), 'modified'),
  };
}

/**
 * Parses a `species/search` response with the `THREAT` facet into one count per Red List
 * category. A category with no facet entry is zero. Throws `ProviderDataError` when `count` or
 * the facet is missing, a facet name is not one of the eight Red List statuses, a count is not a
 * whole number, or the facet counts add up to more than `count` or fall short of it by more than
 * `MAX_UNCATEGORISED_SHARE`. `where` names the query in the messages.
 */
export function parseGbifThreatCounts(json: unknown, where: string): GbifThreatCounts {
  if (!isRecord(json) || !isNonNegativeInteger(json.count)) {
    throw new ProviderDataError(`GBIF ${where} response has no integer "count"`);
  }
  const total = json.count;

  const facets = Array.isArray(json.facets) ? (json.facets as unknown[]) : [];
  const threat = facets.find(
    (facet): facet is Record<string, unknown> => isRecord(facet) && facet.field === 'THREAT',
  );
  if (!threat || !Array.isArray(threat.counts)) {
    throw new ProviderDataError(`GBIF ${where} response has no THREAT facet`);
  }

  const counts = Object.fromEntries(
    IUCN_CATEGORY_CODES.map((code) => [code, 0]),
  ) as IucnCategoryCounts;
  const seen = new Set<string>();
  let sum = 0;

  for (const entry of threat.counts as unknown[]) {
    if (!isRecord(entry) || typeof entry.name !== 'string' || !isNonNegativeInteger(entry.count)) {
      throw new ProviderDataError(`GBIF ${where} response has a malformed THREAT facet entry`);
    }
    if (!Object.hasOwn(GBIF_STATUS_CODES, entry.name)) {
      throw new ProviderDataError(`GBIF ${where} response has an unknown status "${entry.name}"`);
    }
    if (seen.has(entry.name)) {
      throw new ProviderDataError(`GBIF ${where} response repeats the status "${entry.name}"`);
    }
    seen.add(entry.name);
    counts[GBIF_STATUS_CODES[entry.name]] = entry.count;
    sum += entry.count;
  }

  if (sum > total) {
    throw new ProviderDataError(
      `GBIF ${where} response facet counts add up to ${sum}, more than "count" ${total}`,
    );
  }

  if (total - sum > total * MAX_UNCATEGORISED_SHARE) {
    throw new ProviderDataError(
      `GBIF ${where} response facet counts add up to ${sum}, too few for "count" ${total}`,
    );
  }

  return { total, counts };
}

/**
 * Sanity guards over the whole checklist: the overall query has species in every category, every
 * group has at least one species and no more than the overall count, and the groups together fit
 * inside the overall query, in total and per category. A taxon key renumbered to another taxon of
 * a plausible size is not detected.
 */
export function assertGroupsConsistent(
  overall: GbifThreatCounts,
  groups: readonly { id: string; counts: GbifThreatCounts }[],
): void {
  for (const code of IUCN_CATEGORY_CODES) {
    if (overall.counts[code] === 0) {
      throw new ProviderDataError(`GBIF overall response has no species in category ${code}`);
    }
  }

  let groupSum = 0;
  for (const { id, counts } of groups) {
    if (counts.total === 0) {
      throw new ProviderDataError(
        `GBIF group "${id}" has no species: its taxon key may have changed`,
      );
    }
    if (counts.total > overall.total) {
      throw new ProviderDataError(
        `GBIF group "${id}" has ${counts.total} species, more than the ${overall.total} assessed`,
      );
    }
    groupSum += counts.total;
  }

  if (groupSum > overall.total) {
    throw new ProviderDataError(
      `GBIF groups add up to ${groupSum} species, more than the ${overall.total} assessed`,
    );
  }

  for (const code of IUCN_CATEGORY_CODES) {
    const inGroups = groups.reduce((sum, { counts }) => sum + counts.counts[code], 0);
    if (inGroups > overall.counts[code]) {
      throw new ProviderDataError(
        `GBIF groups have ${inGroups} species in category ${code}, more than the ${overall.counts[code]} overall`,
      );
    }
  }
}
