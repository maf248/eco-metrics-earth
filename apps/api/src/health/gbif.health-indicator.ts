import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HttpHealthIndicator } from '@nestjs/terminus';

import { USER_AGENT } from '../common/http/outbound-http-client.service';
import { AppConfigService } from '../config/app-config.service';
import { GBIF_DATASET_KEY } from '../modules/providers/gbif/gbif.constants';

/** Milliseconds the provider has to answer the reachability probe. */
export const GBIF_HEALTH_TIMEOUT_MS = 3000;

/** Reachability of GBIF, with a `HEAD` request for the Red List checklist dataset record. */
@Injectable()
export class GbifHealthIndicator {
  constructor(
    private readonly http: HttpHealthIndicator,
    private readonly httpService: HttpService,
    private readonly appConfig: AppConfigService,
  ) {}

  check(): Promise<HealthIndicatorResult<'gbif'>> {
    return this.http.pingCheck(
      'gbif',
      `${this.appConfig.gbifBaseUrl}/dataset/${GBIF_DATASET_KEY}`,
      {
        httpClient: this.httpService,
        method: 'HEAD',
        timeout: GBIF_HEALTH_TIMEOUT_MS,
        headers: { 'User-Agent': USER_AGENT },
      },
    );
  }
}
