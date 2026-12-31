import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

import type { MetricSeries } from '@eco-metrics/shared';

import { OutboundHttpClient } from '../../../common/http/outbound-http-client.service';
import { isRecord } from '../../../common/validation/type-guards';
import { AppConfigService } from '../../../config/app-config.service';

import { OwidClientError, OwidInvalidParameterError, OwidParseError } from './owid-errors';
import type {
  OwidDatedSeries,
  OwidGrapherDatedSeriesOptions,
  OwidGrapherNamedSeriesOptions,
  OwidNamedSeries,
  OwidGrapherSeriesOptions,
  OwidIndicatorData,
  OwidIndicatorMetadata,
  OwidIndicatorMetadataEntity,
  OwidGrapherTab,
} from './owid.types';
import {
  type GrapherDatedTable,
  type GrapherNamedTable,
  type GrapherTable,
  parseGrapherDatedTable,
  parseGrapherNamedTable,
  parseGrapherTable,
  selectDatedColumns,
  selectGrapherColumn,
  selectNamedSeries,
} from './parseGrapherCsv';

const SLUG_PATTERN = /^[a-z0-9-]+$/;
const COUNTRY_CODE_PATTERN = /^[A-Z0-9_]+$/;
// Entity names as charts spell them: letters, digits, spaces, hyphens, apostrophes and periods.
// `~` separates the names in the request and is never allowed inside one.
const ENTITY_NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} '.-]*$/u;
const GRAPHER_TABS: readonly OwidGrapherTab[] = ['chart', 'map', 'table'];

function validateSlug(slug: string): void {
  if (!SLUG_PATTERN.test(slug)) {
    throw new OwidInvalidParameterError(
      `Invalid OWID grapher slug "${slug}". Slug must be a non-empty lowercase kebab string.`,
    );
  }
}

function validateTab(tab: OwidGrapherTab | undefined): void {
  if (tab === undefined) {
    return;
  }

  if (!GRAPHER_TABS.includes(tab)) {
    throw new OwidInvalidParameterError(
      `Invalid tab "${String(tab)}". Must be one of: ${GRAPHER_TABS.join(', ')}.`,
    );
  }
}

function validateCountryCodes(country: string[] | undefined): void {
  if (country === undefined) {
    return;
  }

  if (!Array.isArray(country)) {
    throw new OwidInvalidParameterError(
      'Invalid country option: must be an array of entity codes.',
    );
  }

  for (const code of country) {
    if (typeof code !== 'string' || !COUNTRY_CODE_PATTERN.test(code)) {
      throw new OwidInvalidParameterError(
        `Invalid country code "${String(code)}". Codes must match the OWID entity code format.`,
      );
    }
  }
}

function validateEntityNames(entities: string[]): void {
  if (!Array.isArray(entities) || entities.length === 0) {
    throw new OwidInvalidParameterError(
      'Invalid entities option: must be a non-empty array of entity names.',
    );
  }

  for (const name of entities) {
    if (typeof name !== 'string' || !ENTITY_NAME_PATTERN.test(name) || name.endsWith(' ')) {
      throw new OwidInvalidParameterError(
        `Invalid entity name "${String(name)}". Names may only hold letters, digits, spaces, hyphens, apostrophes and periods.`,
      );
    }
  }

  if (new Set(entities).size !== entities.length) {
    throw new OwidInvalidParameterError('Invalid entities option: names must not repeat.');
  }
}

function validateColumns(columns: string[]): void {
  if (!Array.isArray(columns) || columns.length === 0) {
    throw new OwidInvalidParameterError(
      'Invalid columns option: must be a non-empty array of column short names.',
    );
  }
}

function validateTimeRange(timeRange: { from: number; to: number } | undefined): void {
  if (timeRange === undefined) {
    return;
  }

  const { from, to } = timeRange;
  if (!Number.isInteger(from) || !Number.isInteger(to)) {
    throw new OwidInvalidParameterError(
      `Invalid timeRange: from (${String(from)}) and to (${String(to)}) must be integers.`,
    );
  }

  if (from > to) {
    throw new OwidInvalidParameterError(
      `Invalid timeRange: from (${from}) cannot be greater than to (${to}).`,
    );
  }
}

function validateIndicatorId(indicatorId: number): void {
  if (!Number.isInteger(indicatorId) || indicatorId <= 0) {
    throw new OwidInvalidParameterError(
      `Invalid indicator id "${String(indicatorId)}". Must be a positive integer.`,
    );
  }
}

function validateIndicatorData(data: unknown, indicatorId: number): OwidIndicatorData {
  if (!data || typeof data !== 'object') {
    throw new OwidParseError(
      `Malformed indicator data response for id ${indicatorId}: expected an object.`,
    );
  }

  const payload = data as Record<string, unknown>;
  const { values, years, entities } = payload;

  if (!Array.isArray(values) || !Array.isArray(years) || !Array.isArray(entities)) {
    throw new OwidParseError(
      `Malformed indicator data response for id ${indicatorId}: missing values, years, or entities arrays.`,
    );
  }

  if (values.length !== years.length || values.length !== entities.length) {
    throw new OwidParseError(
      `Malformed indicator data response for id ${indicatorId}: values, years, and entities arrays have unequal lengths.`,
    );
  }

  const validatedYears: number[] = [];
  const validatedEntities: number[] = [];
  const validatedValues: (number | null)[] = [];

  for (let i = 0; i < values.length; i++) {
    const year = years[i];
    const entity = entities[i];
    const value = values[i];

    if (typeof year !== 'number' || !Number.isInteger(year)) {
      throw new OwidParseError(
        `Malformed indicator data response for id ${indicatorId}: year at index ${i} is not an integer.`,
      );
    }

    if (typeof entity !== 'number' || !Number.isInteger(entity)) {
      throw new OwidParseError(
        `Malformed indicator data response for id ${indicatorId}: entity at index ${i} is not an integer.`,
      );
    }

    if (value !== null && (typeof value !== 'number' || !Number.isFinite(value))) {
      throw new OwidParseError(
        `Malformed indicator data response for id ${indicatorId}: value at index ${i} is not a finite number or null.`,
      );
    }

    validatedYears.push(year);
    validatedEntities.push(entity);
    validatedValues.push(value);
  }

  return {
    indicatorId,
    years: validatedYears,
    entities: validatedEntities,
    values: validatedValues,
  };
}

function validateIndicatorMetadata(data: unknown, indicatorId: number): OwidIndicatorMetadata {
  try {
    return parseIndicatorMetadata(data);
  } catch (error) {
    if (error instanceof OwidClientError) {
      throw error.withContext(`OWID indicator ${indicatorId}`);
    }
    throw error;
  }
}

function parseIndicatorMetadata(data: unknown): OwidIndicatorMetadata {
  if (!data || typeof data !== 'object') {
    throw new OwidParseError('Malformed indicator metadata response: expected an object.');
  }

  const payload = data as Record<string, unknown>;
  const requiredStringFields = [
    'name',
    'unit',
    'shortUnit',
    'datasetName',
    'datasetVersion',
    'timespan',
    'updatedAt',
  ] as const;

  for (const field of requiredStringFields) {
    if (typeof payload[field] !== 'string') {
      throw new OwidParseError(
        `Malformed indicator metadata response: missing or invalid field "${field}".`,
      );
    }
  }

  if (typeof payload.id !== 'number') {
    throw new OwidParseError(
      'Malformed indicator metadata response: missing or invalid field "id".',
    );
  }

  // A JSON null means the provider has no description: treated as absent.
  const { descriptionShort } = payload;
  if (
    descriptionShort !== undefined &&
    descriptionShort !== null &&
    typeof descriptionShort !== 'string'
  ) {
    throw new OwidParseError(
      'Malformed indicator metadata response: invalid field "descriptionShort".',
    );
  }

  const dimensions = payload.dimensions as Record<string, unknown> | undefined;
  if (!dimensions || typeof dimensions !== 'object') {
    throw new OwidParseError('Malformed indicator metadata response: missing dimensions object.');
  }

  const entitiesDimension = dimensions.entities as Record<string, unknown> | undefined;
  if (!entitiesDimension || typeof entitiesDimension !== 'object') {
    throw new OwidParseError(
      'Malformed indicator metadata response: missing dimensions.entities object.',
    );
  }

  const entityValues = entitiesDimension.values;
  if (!Array.isArray(entityValues)) {
    throw new OwidParseError(
      'Malformed indicator metadata response: dimensions.entities.values is not an array.',
    );
  }

  const entities: OwidIndicatorMetadataEntity[] = [];
  for (let i = 0; i < entityValues.length; i++) {
    const item = entityValues[i];
    if (!item || typeof item !== 'object') {
      throw new OwidParseError(
        `Malformed indicator metadata response: entity at index ${i} is not an object.`,
      );
    }

    const entity = item as Record<string, unknown>;
    if (
      typeof entity.id !== 'number' ||
      typeof entity.name !== 'string' ||
      (typeof entity.code !== 'string' && entity.code !== null)
    ) {
      throw new OwidParseError(
        `Malformed indicator metadata response: entity at index ${i} is missing id, name, or code.`,
      );
    }

    entities.push({
      id: entity.id,
      name: entity.name,
      code: typeof entity.code === 'string' ? entity.code : null,
    });
  }

  return {
    id: payload.id,
    name: payload.name as string,
    unit: payload.unit as string,
    shortUnit: payload.shortUnit as string,
    datasetName: payload.datasetName as string,
    datasetVersion: payload.datasetVersion as string,
    timespan: payload.timespan as string,
    updatedAt: payload.updatedAt as string,
    descriptionShort:
      typeof payload.descriptionShort === 'string' ? payload.descriptionShort : null,
    entities,
  };
}

/** Reads the current indicator id of every column from a chart's metadata. */
function parseGrapherIndicatorIds(data: unknown): Record<string, number> {
  const columns = isRecord(data) ? data.columns : undefined;
  if (!isRecord(columns) || Object.keys(columns).length === 0) {
    throw new OwidParseError('Malformed chart metadata response: missing or empty columns object.');
  }

  return Object.fromEntries(
    Object.entries(columns).map(([column, entry]) => {
      const id = isRecord(entry) ? entry.owidVariableId : undefined;
      if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) {
        throw new OwidParseError(
          `Malformed chart metadata response: column "${column}" has no valid indicator id.`,
        );
      }
      return [column, id];
    }),
  );
}

// Sorted and de-duplicated so equivalent selections share one cache entry and
// one request; an empty list means no country filter, same as omitting it.
function normalizeCountries(country: string[] | undefined): string[] {
  return [...new Set(country ?? [])].sort();
}

// The column is deliberately not part of the key: the cached table keeps every
// value column, so one download serves any column selection.
function buildGrapherCacheKey(slug: string, options: OwidGrapherSeriesOptions): string {
  const countries = normalizeCountries(options.country);
  const country = countries.length > 0 ? countries.join('~') : 'all';
  const time = options.timeRange ? `${options.timeRange.from}..${options.timeRange.to}` : 'all';
  const tab = options.tab ? `:tab=${options.tab}` : '';
  return `owid:grapher:${slug}:c=${country}:t=${time}${tab}`;
}

function buildGrapherUrl(baseUrl: string, slug: string, options: OwidGrapherSeriesOptions): string {
  const params: string[] = ['v=1', 'csvType=filtered', 'useColumnShortNames=true'];

  if (options.tab) {
    params.push(`tab=${options.tab}`);
  }

  const countries = normalizeCountries(options.country);
  if (countries.length > 0) {
    params.push(`country=${countries.join('~')}`);
  }

  if (options.timeRange) {
    params.push(`time=${options.timeRange.from}..${options.timeRange.to}`);
  }

  return `${baseUrl}/${slug}.csv?${params.join('&')}`;
}

@Injectable()
export class OwidClient {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly httpClient: OutboundHttpClient,
    private readonly appConfig: AppConfigService,
  ) {}

  async getIndicatorData(indicatorId: number): Promise<OwidIndicatorData> {
    validateIndicatorId(indicatorId);

    const key = `owid:indicator-data:${indicatorId}`;
    const url = `${this.appConfig.owidApiBaseUrl}/indicators/${indicatorId}.data.json`;

    const payload = await this.cache.wrap<OwidIndicatorData>(key, async () => {
      const data = await this.fetchJson(url, `indicator ${indicatorId} data`);
      return validateIndicatorData(data, indicatorId);
    });

    return structuredClone(payload);
  }

  async getIndicatorMetadata(indicatorId: number): Promise<OwidIndicatorMetadata> {
    validateIndicatorId(indicatorId);

    const key = `owid:indicator-metadata:${indicatorId}`;
    const url = `${this.appConfig.owidApiBaseUrl}/indicators/${indicatorId}.metadata.json`;

    const payload = await this.cache.wrap<OwidIndicatorMetadata>(key, async () => {
      const data = await this.fetchJson(url, `indicator ${indicatorId} metadata`);
      return validateIndicatorMetadata(data, indicatorId);
    });

    return structuredClone(payload);
  }

  /**
   * The current indicator id of every column of a chart, by column short name. For datasets that
   * OWID republishes under new ids at each update: a pinned id would keep answering with the
   * version it was written for. Pass the id to {@link getIndicatorMetadata}.
   */
  async getGrapherIndicatorIds(slug: string): Promise<Record<string, number>> {
    validateSlug(slug);

    const key = `owid:grapher-indicators:${slug}`;
    const url = `${this.appConfig.owidGrapherBaseUrl}/${slug}.metadata.json?v=1&useColumnShortNames=true`;

    try {
      const ids = await this.cache.wrap<Record<string, number>>(key, async () =>
        parseGrapherIndicatorIds(await this.fetchJson(url, `chart "${slug}" metadata`)),
      );
      return { ...ids };
    } catch (error) {
      if (error instanceof OwidClientError) {
        throw error.withContext(`OWID chart "${slug}"`);
      }
      throw error;
    }
  }

  async getGrapherSeries(
    slug: string,
    options: OwidGrapherSeriesOptions = {},
  ): Promise<MetricSeries[]> {
    validateSlug(slug);
    validateTab(options.tab);
    validateCountryCodes(options.country);
    validateTimeRange(options.timeRange);

    const key = buildGrapherCacheKey(slug, options);
    const url = buildGrapherUrl(this.appConfig.owidGrapherBaseUrl, slug, options);

    try {
      const table = await this.cache.wrap<GrapherTable>(key, async () =>
        parseGrapherTable(await this.httpClient.getText(url)),
      );
      // selectGrapherColumn builds fresh objects, so the result never shares
      // references with the cached table.
      return selectGrapherColumn(table, options.column);
    } catch (error) {
      if (error instanceof OwidClientError) {
        throw error.withContext(`OWID chart "${slug}"`);
      }
      throw error;
    }
  }

  /**
   * Reads a date-indexed chart (`entity,day,<columns...>`, no `code` column) for
   * one entity: ascending ISO dates, one `number | null` per requested column.
   * Cached under its own namespace; the cached table keeps every column.
   */
  async getGrapherDatedSeries(
    slug: string,
    options: OwidGrapherDatedSeriesOptions,
  ): Promise<OwidDatedSeries> {
    validateSlug(slug);
    validateTab(options.tab);
    validateCountryCodes(options.country);

    const countries = normalizeCountries(options.country);
    const country = countries.length > 0 ? countries.join('~') : 'all';
    const tab = options.tab ? `:tab=${options.tab}` : '';
    const key = `owid:grapher-dated:${slug}:c=${country}${tab}`;
    const url = buildGrapherUrl(this.appConfig.owidGrapherBaseUrl, slug, {
      tab: options.tab,
      country: options.country,
    });

    try {
      const table = await this.cache.wrap<GrapherDatedTable>(key, async () =>
        parseGrapherDatedTable(await this.httpClient.getText(url)),
      );
      return selectDatedColumns(table, options.columns);
    } catch (error) {
      if (error instanceof OwidClientError) {
        throw error.withContext(`OWID chart "${slug}"`);
      }
      throw error;
    }
  }

  /**
   * Reads a chart whose entities are addressed by name (some have no OWID code, such as the
   * regions of the Living Planet Index): one entry per requested name, in that order, with its
   * ascending years and one `number | null` array per requested column. Cached under its own
   * namespace; the cached table keeps every column.
   */
  async getGrapherNamedSeries(
    slug: string,
    options: OwidGrapherNamedSeriesOptions,
  ): Promise<OwidNamedSeries[]> {
    validateSlug(slug);
    validateTab(options.tab);
    validateEntityNames(options.entities);
    validateColumns(options.columns);

    const country = options.entities.join('~');
    const tab = options.tab ? `:tab=${options.tab}` : '';
    const key = `owid:grapher-named:${slug}:e=${country}${tab}`;
    const params = ['v=1', 'csvType=filtered', 'useColumnShortNames=true'];
    if (options.tab) {
      params.push(`tab=${options.tab}`);
    }
    params.push(`country=${options.entities.map(encodeURIComponent).join('~')}`);
    const url = `${this.appConfig.owidGrapherBaseUrl}/${slug}.csv?${params.join('&')}`;

    try {
      const table = await this.cache.wrap<GrapherNamedTable>(key, async () =>
        parseGrapherNamedTable(await this.httpClient.getText(url)),
      );
      return selectNamedSeries(table, options.entities, options.columns);
    } catch (error) {
      if (error instanceof OwidClientError) {
        throw error.withContext(`OWID chart "${slug}"`);
      }
      throw error;
    }
  }

  private async fetchJson(url: string, resource: string): Promise<unknown> {
    try {
      return await this.httpClient.getJson(url);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new OwidParseError(`Malformed JSON response for OWID ${resource}.`, {
          cause: error,
        });
      }
      throw error;
    }
  }
}
