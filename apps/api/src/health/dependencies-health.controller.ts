import { Controller, Get, HttpStatus, Res, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthCheckResult, HealthCheckService } from '@nestjs/terminus';
import type { Response } from 'express';

import { CopernicusClimatePulseHealthIndicator } from './copernicus-climate-pulse.health-indicator';
import { FaostatHealthIndicator } from './faostat.health-indicator';
import { GbifHealthIndicator } from './gbif.health-indicator';
import { NoaaLsaHealthIndicator } from './noaa-lsa.health-indicator';
import { NsidcHealthIndicator } from './nsidc.health-indicator';
import { OwidHealthIndicator } from './owid.health-indicator';
import { WgmsHealthIndicator } from './wgms.health-indicator';
import { WorldBankHealthIndicator } from './world-bank.health-indicator';

/**
 * Reachability of external providers. Separate from the liveness probe
 * (`HealthController`), which must never call a provider: Cloud Run uses
 * liveness to start instances.
 */
@ApiTags('Health')
@Controller('health')
export class DependenciesHealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly owid: OwidHealthIndicator,
    private readonly copernicusClimatePulse: CopernicusClimatePulseHealthIndicator,
    private readonly noaaLsa: NoaaLsaHealthIndicator,
    private readonly gbif: GbifHealthIndicator,
    private readonly worldBank: WorldBankHealthIndicator,
    private readonly wgms: WgmsHealthIndicator,
    private readonly nsidc: NsidcHealthIndicator,
    private readonly faostat: FaostatHealthIndicator,
  ) {}

  @Get('dependencies')
  @ApiOperation({
    summary: 'Dependencies health check',
    description:
      'Checks that external data providers are reachable. Returns the Terminus result ' +
      '(not the ApiResponse envelope): 200 when every provider is up, 503 otherwise.',
  })
  @ApiResponse({
    status: 200,
    description: 'Every provider is reachable',
    schema: {
      example: {
        status: 'ok',
        info: {
          owid: { status: 'up' },
          'copernicus-climate-pulse': { status: 'up' },
          'noaa-lsa': { status: 'up' },
          gbif: { status: 'up' },
          'world-bank': { status: 'up' },
          wgms: { status: 'up' },
          nsidc: { status: 'up' },
          faostat: { status: 'up' },
        },
        error: {},
        details: {
          owid: { status: 'up' },
          'copernicus-climate-pulse': { status: 'up' },
          'noaa-lsa': { status: 'up' },
          gbif: { status: 'up' },
          'world-bank': { status: 'up' },
          wgms: { status: 'up' },
          nsidc: { status: 'up' },
          faostat: { status: 'up' },
        },
      },
    },
  })
  @ApiResponse({ status: 503, description: 'At least one provider is unreachable' })
  async check(@Res({ passthrough: true }) response: Response): Promise<HealthCheckResult> {
    try {
      return await this.health.check([
        () => this.owid.check(),
        () => this.copernicusClimatePulse.check(),
        () => this.noaaLsa.check(),
        () => this.gbif.check(),
        () => this.worldBank.check(),
        () => this.wgms.check(),
        () => this.nsidc.check(),
        () => this.faostat.check(),
      ]);
    } catch (error) {
      // Terminus signals failure with a ServiceUnavailableException whose response is the
      // result object. Return it as the body so the global filter does not flatten it.
      if (error instanceof ServiceUnavailableException) {
        response.status(HttpStatus.SERVICE_UNAVAILABLE);
        return error.getResponse() as HealthCheckResult;
      }
      throw error;
    }
  }
}
