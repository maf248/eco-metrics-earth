import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

import { OutboundHttpClient } from '../../../common/http/outbound-http-client.service';
import { AppConfigService } from '../../../config/app-config.service';

import { type FaostatZipLimits, readFaostatZip } from './faostat-zip';
import { FAOSTAT_MAX_DOWNLOAD_BYTES, FAOSTAT_ZIP_FILE } from './faostat.constants';
import type { FaostatRows } from './faostat.parser';

/** The parsed file, with the date it was published and the time it was downloaded. */
export interface FaostatFile {
  /** The World and the mapped countries, thousand hectares by year. */
  rows: FaostatRows;
  /** The `Last-Modified` header of the zip as an ISO 8601 time; absent when the server sent none. */
  lastModified?: string;
  /** ISO 8601 time of the download that filled the cache, stable until the entry expires. */
  retrievedAt: string;
}

/**
 * Injection token of the zip limits. The module provides none (the constants apply); a test
 * provides smaller ones to fit a trimmed fixture, which has fewer countries than the real file.
 */
export const FAOSTAT_ZIP_LIMITS = Symbol('FAOSTAT_ZIP_LIMITS');

const CACHE_KEY = `faostat:${FAOSTAT_ZIP_FILE}`;

/** `Last-Modified` header (an HTTP date) as an ISO 8601 time, or `undefined` when it is not a date. */
function toIsoTime(header: string | undefined): string | undefined {
  if (header === undefined) {
    return undefined;
  }
  const time = Date.parse(header);
  return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}

@Injectable()
export class FaostatClient {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly httpClient: OutboundHttpClient,
    private readonly appConfig: AppConfigService,
    @Inject(FAOSTAT_ZIP_LIMITS)
    private readonly limits: FaostatZipLimits,
  ) {}

  /**
   * The Land Use bulk file, downloaded, unzipped as a stream and parsed. Cached for
   * `FAOSTAT_CACHE_TTL_SECONDS`; callers always get a copy. Only the parsed rows are cached, never
   * the 3 MB zip or the 50 MB text.
   */
  async getLandUse(): Promise<FaostatFile> {
    const url = `${this.appConfig.faostatBulkBaseUrl}/${FAOSTAT_ZIP_FILE}`;

    const file = await this.cache.wrap<FaostatFile>(CACHE_KEY, async () => {
      const { body, lastModified } = await this.httpClient.getBytes(
        url,
        FAOSTAT_MAX_DOWNLOAD_BYTES,
      );

      return {
        rows: readFaostatZip(body, this.limits),
        lastModified: toIsoTime(lastModified),
        retrievedAt: new Date().toISOString(),
      };
    });

    return structuredClone(file);
  }
}
