import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HttpHealthIndicator } from '@nestjs/terminus';

import { USER_AGENT } from '../common/http/outbound-http-client.service';
import { AppConfigService } from '../config/app-config.service';
import { FAOSTAT_ZIP_FILE } from '../modules/providers/faostat/faostat.constants';

/** Milliseconds the provider has to answer the reachability probe. */
export const FAOSTAT_HEALTH_TIMEOUT_MS = 3000;

/** Reachability of the FAOSTAT bulk download host, with a `HEAD` request on the Land Use zip. */
@Injectable()
export class FaostatHealthIndicator {
  constructor(
    private readonly http: HttpHealthIndicator,
    private readonly httpService: HttpService,
    private readonly appConfig: AppConfigService,
  ) {}

  check(): Promise<HealthIndicatorResult<'faostat'>> {
    return this.http.pingCheck(
      'faostat',
      `${this.appConfig.faostatBulkBaseUrl}/${FAOSTAT_ZIP_FILE}`,
      {
        httpClient: this.httpService,
        method: 'HEAD',
        timeout: FAOSTAT_HEALTH_TIMEOUT_MS,
        headers: { 'User-Agent': USER_AGENT },
      },
    );
  }
}
