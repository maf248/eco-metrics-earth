import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { HealthIndicatorResult, HttpHealthIndicator } from '@nestjs/terminus';

import { USER_AGENT } from '../common/http/outbound-http-client.service';
import { AppConfigService } from '../config/app-config.service';

/** Milliseconds the provider has to answer the reachability probe. */
export const WORLD_BANK_HEALTH_TIMEOUT_MS = 3000;

/** The record of the World aggregate: a small response. */
export const WORLD_BANK_HEALTH_PROBE_PATH = '/country/WLD?format=json';

/** Reachability of World Bank Open Data, with a `HEAD` request. */
@Injectable()
export class WorldBankHealthIndicator {
  constructor(
    private readonly http: HttpHealthIndicator,
    private readonly httpService: HttpService,
    private readonly appConfig: AppConfigService,
  ) {}

  check(): Promise<HealthIndicatorResult<'world-bank'>> {
    return this.http.pingCheck(
      'world-bank',
      `${this.appConfig.worldBankBaseUrl}${WORLD_BANK_HEALTH_PROBE_PATH}`,
      {
        httpClient: this.httpService,
        method: 'HEAD',
        timeout: WORLD_BANK_HEALTH_TIMEOUT_MS,
        headers: { 'User-Agent': USER_AGENT },
      },
    );
  }
}
