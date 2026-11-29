import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

import type { IucnCategoryCounts, SpeciesGroupId } from '@eco-metrics/shared';

import { mapWithConcurrency } from '../../../common/concurrency/map-with-concurrency';
import { ProviderDataError } from '../../../common/errors/provider-error';
import { OutboundHttpClient } from '../../../common/http/outbound-http-client.service';
import { AppConfigService } from '../../../config/app-config.service';

import { GBIF_CONCURRENCY, GBIF_DATASET_KEY, GBIF_GROUPS } from './gbif.constants';
import {
  type GbifDataset,
  assertGroupsConsistent,
  parseGbifDataset,
  parseGbifThreatCounts,
} from './gbif.parser';

/** The checklist counts, overall and per taxonomic group, and when they were retrieved. */
export interface GbifChecklist {
  dataset: GbifDataset;
  overall: IucnCategoryCounts;
  /** In the order of `GBIF_GROUPS`. */
  groups: { id: SpeciesGroupId; counts: IucnCategoryCounts }[];
  /** ISO 8601 time of the download that filled the cache, stable until the entry expires. */
  retrievedAt: string;
}

const CACHE_KEY = `gbif:checklist:${GBIF_DATASET_KEY}`;

type Request =
  | { kind: 'dataset'; url: string }
  | { kind: 'overall'; url: string }
  | { kind: 'group'; id: SpeciesGroupId; url: string };

@Injectable()
export class GbifClient {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly httpClient: OutboundHttpClient,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * The IUCN Red List counts: ten requests (the dataset record, the overall counts and one query
   * per group) through a bounded-concurrency helper. The first failure rejects the whole
   * assembly, so nothing partial is returned or cached. Cached for `GBIF_CACHE_TTL_SECONDS`;
   * callers always get a copy.
   */
  async getChecklist(): Promise<GbifChecklist> {
    const checklist = await this.cache.wrap<GbifChecklist>(CACHE_KEY, () => this.assemble());

    return structuredClone(checklist);
  }

  private buildRequests(): Request[] {
    const base = this.appConfig.gbifBaseUrl;
    const search = `${base}/species/search?datasetKey=${GBIF_DATASET_KEY}&rank=SPECIES&limit=0&facet=threat`;

    return [
      { kind: 'dataset', url: `${base}/dataset/${GBIF_DATASET_KEY}` },
      { kind: 'overall', url: search },
      ...GBIF_GROUPS.map(({ id, taxonKeys }) => ({
        kind: 'group' as const,
        id,
        url: `${search}${taxonKeys.map((key) => `&highertaxonKey=${key}`).join('')}`,
      })),
    ];
  }

  private async assemble(): Promise<GbifChecklist> {
    const responses = await mapWithConcurrency(this.buildRequests(), GBIF_CONCURRENCY, (request) =>
      this.fetchJson(request.url),
    );

    const [datasetJson, overallJson, ...groupJsons] = responses;
    const dataset = parseGbifDataset(datasetJson);
    const overall = parseGbifThreatCounts(overallJson, 'overall query');
    const groups = GBIF_GROUPS.map(({ id }, index) => ({
      id,
      counts: parseGbifThreatCounts(groupJsons[index], `"${id}" query`),
    }));
    assertGroupsConsistent(overall, groups);

    return {
      dataset,
      overall: overall.counts,
      groups: groups.map(({ id, counts }) => ({ id, counts: counts.counts })),
      retrievedAt: new Date().toISOString(),
    };
  }

  private async fetchJson(url: string): Promise<unknown> {
    try {
      return await this.httpClient.getJson(url);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new ProviderDataError('GBIF answered with a body that is not valid JSON', {
          cause: error,
        });
      }
      throw error;
    }
  }
}
