import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

import type { ThreatenedGroupId } from '@eco-metrics/shared';

import { ProviderDataError } from '../../../common/errors/provider-error';
import { OutboundHttpClient } from '../../../common/http/outbound-http-client.service';
import { AppConfigService } from '../../../config/app-config.service';

import {
  THREATENED_SPECIES_YEAR,
  WORLD_BANK_INDICATORS,
  WORLD_BANK_PER_PAGE,
} from './world-bank.constants';
import {
  type WorldBankIndicator,
  type WorldBankThreatenedSpecies,
  combineWorldBankIndicators,
  parseWorldBankIndicator,
} from './world-bank.parser';

const CACHE_KEY = `world-bank:threatened-species:${THREATENED_SPECIES_YEAR}`;

@Injectable()
export class WorldBankClient {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly httpClient: OutboundHttpClient,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * The threatened species counts of every country for 2022: one request per indicator, all
   * four needed (the first failure rejects the read and nothing is cached). Cached for
   * `WORLD_BANK_CACHE_TTL_SECONDS`; callers always get a copy.
   */
  async getThreatenedSpecies(): Promise<WorldBankThreatenedSpecies> {
    const result = await this.cache.wrap<WorldBankThreatenedSpecies>(CACHE_KEY, () =>
      this.assemble(),
    );

    return structuredClone(result);
  }

  private async assemble(): Promise<WorldBankThreatenedSpecies> {
    const base = this.appConfig.worldBankBaseUrl;
    const parsed = await Promise.all(
      WORLD_BANK_INDICATORS.map(async ({ id, group }) => {
        const url = `${base}/country/all/indicator/${id}?format=json&per_page=${WORLD_BANK_PER_PAGE}&date=${THREATENED_SPECIES_YEAR}`;
        return [group, parseWorldBankIndicator(await this.fetchJson(url), id)] as const;
      }),
    );

    return combineWorldBankIndicators(
      Object.fromEntries(parsed) as Record<ThreatenedGroupId, WorldBankIndicator>,
    );
  }

  private async fetchJson(url: string): Promise<unknown> {
    try {
      return await this.httpClient.getJson(url);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new ProviderDataError('World Bank answered with a body that is not valid JSON', {
          cause: error,
        });
      }
      throw error;
    }
  }
}
