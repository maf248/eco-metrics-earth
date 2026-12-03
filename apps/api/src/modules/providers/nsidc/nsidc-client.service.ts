import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

import { SEA_ICE_HEMISPHERE_IDS, type SeaIceHemisphereId } from '@eco-metrics/shared';

import { ProviderDataError } from '../../../common/errors/provider-error';
import { OutboundHttpClient } from '../../../common/http/outbound-http-client.service';
import { AppConfigService } from '../../../config/app-config.service';

import { NSIDC_FILES } from './nsidc.constants';
import {
  type NsidcClimatology,
  type NsidcDailyRow,
  parseNsidcClimatologyCsv,
  parseNsidcDailyCsv,
} from './nsidc.parser';

/** The daily observations and the climatology averages of one hemisphere. */
export interface NsidcHemisphereSeries {
  /** In date order. */
  daily: NsidcDailyRow[];
  /** One average per day of the year, `DOY` 1 to 366. */
  climatology: number[];
}

/** The four parsed files and when they were downloaded (the files carry no timestamp). */
export interface NsidcSeaIce {
  baseline: NsidcClimatology['baseline'];
  hemispheres: Record<SeaIceHemisphereId, NsidcHemisphereSeries>;
  /** ISO 8601 time of the download that filled the cache, stable until the entry expires. */
  retrievedAt: string;
}

const CACHE_KEY = 'nsidc:sea-ice-index';

@Injectable()
export class NsidcClient {
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly httpClient: OutboundHttpClient,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * The daily extent and the climatology of both hemispheres, parsed and validated. The four files
   * are read in parallel and all or nothing: one failed or invalid file rejects the whole, so a
   * hemisphere is never served alone. Cached for `NSIDC_CACHE_TTL_SECONDS`; callers always get a
   * copy. `retrievedAt` is the time of the download behind the cached entry, so it does not change
   * with every request (a changing timestamp would rewrite the snapshot each time).
   */
  async getSeaIce(): Promise<NsidcSeaIce> {
    const seaIce = await this.cache.wrap<NsidcSeaIce>(CACHE_KEY, () => this.download());

    return structuredClone(seaIce);
  }

  private async download(): Promise<NsidcSeaIce> {
    const read = (path: string): Promise<string> =>
      this.httpClient.getText(`${this.appConfig.nsidcBaseUrl}/${path}`);

    const [arctic, antarctic] = await Promise.all(
      SEA_ICE_HEMISPHERE_IDS.map(async (id) => {
        const [daily, climatology] = await Promise.all([
          read(NSIDC_FILES[id].daily),
          read(NSIDC_FILES[id].climatology),
        ]);
        return {
          daily: parseNsidcDailyCsv(daily),
          climatology: parseNsidcClimatologyCsv(climatology),
        };
      }),
    );

    const { baseline } = arctic.climatology;
    if (
      baseline.startYear !== antarctic.climatology.baseline.startYear ||
      baseline.endYear !== antarctic.climatology.baseline.endYear
    ) {
      throw new ProviderDataError('NSIDC climatology baselines of the two hemispheres differ');
    }

    return {
      baseline,
      hemispheres: {
        arctic: { daily: arctic.daily, climatology: arctic.climatology.averages },
        antarctic: { daily: antarctic.daily, climatology: antarctic.climatology.averages },
      },
      retrievedAt: new Date().toISOString(),
    };
  }
}
