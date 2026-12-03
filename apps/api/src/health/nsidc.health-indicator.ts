import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HttpHealthIndicator } from '@nestjs/terminus';

import { USER_AGENT } from '../common/http/outbound-http-client.service';
import { AppConfigService } from '../config/app-config.service';
import { NSIDC_HEALTH_FILE } from '../modules/providers/nsidc/nsidc.constants';

/** Milliseconds the provider has to answer the reachability probe. */
export const NSIDC_HEALTH_TIMEOUT_MS = 3000;

/** Reachability of the National Snow and Ice Data Center (northern daily file), with a `HEAD` request. */
@Injectable()
export class NsidcHealthIndicator {
  constructor(
    private readonly http: HttpHealthIndicator,
    private readonly httpService: HttpService,
    private readonly appConfig: AppConfigService,
  ) {}

  check(): Promise<HealthIndicatorResult<'nsidc'>> {
    return this.http.pingCheck('nsidc', `${this.appConfig.nsidcBaseUrl}/${NSIDC_HEALTH_FILE}`, {
      httpClient: this.httpService,
      method: 'HEAD',
      timeout: NSIDC_HEALTH_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
    });
  }
}
