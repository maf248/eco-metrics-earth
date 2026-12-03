import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HttpHealthIndicator } from '@nestjs/terminus';

import { USER_AGENT } from '../common/http/outbound-http-client.service';
import { AppConfigService } from '../config/app-config.service';
import { WGMS_FILE } from '../modules/providers/wgms/wgms.constants';

/** Milliseconds the provider has to answer the reachability probe. */
export const WGMS_HEALTH_TIMEOUT_MS = 3000;

/** Reachability of the World Glacier Monitoring Service, with a `HEAD` request. */
@Injectable()
export class WgmsHealthIndicator {
  constructor(
    private readonly http: HttpHealthIndicator,
    private readonly httpService: HttpService,
    private readonly appConfig: AppConfigService,
  ) {}

  check(): Promise<HealthIndicatorResult<'wgms'>> {
    return this.http.pingCheck('wgms', `${this.appConfig.wgmsBaseUrl}/${WGMS_FILE}`, {
      httpClient: this.httpService,
      method: 'HEAD',
      timeout: WGMS_HEALTH_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
    });
  }
}
