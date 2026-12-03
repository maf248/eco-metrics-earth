import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

import { OutboundHttpClient } from '../../../common/http/outbound-http-client.service';
import { AppConfigService } from '../../../config/app-config.service';

import { WGMS_FILE } from './wgms.constants';
import { parseWgmsCsv, type WgmsRow } from './wgms.parser';

/** The parsed file and when it was downloaded (the CSV carries no timestamp). */
export interface WgmsFile {
  /** One row per year, in file order. */
  rows: WgmsRow[];
  /** ISO 8601 time of the download that filled the cache, stable until the entry expires. */
  retrievedAt: string;
}

const CACHE_KEY = `wgms:${WGMS_FILE}`;

@Injectable()
export class WgmsClient {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly httpClient: OutboundHttpClient,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * The reference glacier series, parsed and validated. Cached for
   * `WGMS_CACHE_TTL_SECONDS`; callers always get a copy. `retrievedAt` is
   * the time of the download behind the cached entry, so it does not change
   * with every request (a changing timestamp would rewrite the snapshot each time).
   */
  async getReferenceGlaciers(): Promise<WgmsFile> {
    const url = `${this.appConfig.wgmsBaseUrl}/${WGMS_FILE}`;

    const file = await this.cache.wrap<WgmsFile>(CACHE_KEY, async () => ({
      rows: parseWgmsCsv(await this.httpClient.getText(url)),
      retrievedAt: new Date().toISOString(),
    }));

    return structuredClone(file);
  }
}
