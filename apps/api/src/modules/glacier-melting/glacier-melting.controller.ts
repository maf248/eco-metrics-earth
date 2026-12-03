import { Controller, Get } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type {
  ApiResponse,
  GlacierGlobalMassChangeData,
  GlacierRegionsData,
  ReferenceGlaciersData,
  SeaIceData,
} from '@eco-metrics/shared';

import { buildProviderEnvelope } from '../../common/envelope/provider-envelope';
import { NSIDC_PUBLISHER, WGMS_PUBLISHER } from '../../common/publishers/publishers';

import { GlacierMeltingDatasetsService } from './glacier-melting-datasets.service';
import { ReferenceGlaciersService } from './reference-glaciers.service';
import { SeaIceService } from './sea-ice.service';

const BAD_GATEWAY = 'The data provider is unavailable or returned invalid data';

/**
 * One endpoint per section: the live ones (`reference-glaciers`, `sea-ice`) have their own
 * provider, `meta.source`, snapshot and `502`, and the static ones (`global-mass-change`,
 * `regions`) never call a provider. One failing never takes the others down. None takes
 * parameters.
 */
@ApiTags('Glacier Melting')
@Controller('glacier-melting')
export class GlacierMeltingController {
  constructor(
    private readonly datasets: GlacierMeltingDatasetsService,
    private readonly referenceGlaciers: ReferenceGlaciersService,
    private readonly seaIce: SeaIceService,
  ) {}

  @Get('global-mass-change')
  @ApiOperation({
    summary: 'Global glacier mass change per year',
    description:
      'Mass change of the world’s glaciers for the calendar years 2000 to 2023 in gigatonnes ' +
      '(negative is ice lost) with its uncertainty and in metres of water equivalent, ' +
      'year-aligned (GlaMBIE 1.0.0, bundled with the API). Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The global series with attribution and both citations' })
  getGlobalMassChange(): ApiResponse<GlacierGlobalMassChangeData> {
    return this.datasets.getGlobalMassChange();
  }

  @Get('regions')
  @ApiOperation({
    summary: 'Glacier mass change per region',
    description:
      'Mass change of the 19 GlaMBIE glacier regions, in region-number order, in gigatonnes and ' +
      'metres of water equivalent per calendar year 2000 to 2023 (bundled with the API). Regions ' +
      '5 and 19 are the glaciers around the Greenland and Antarctic ice sheets, not the ice ' +
      'sheets. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The regional series with attribution and both citations' })
  getRegions(): ApiResponse<GlacierRegionsData> {
    return this.datasets.getRegions();
  }

  @Get('reference-glaciers')
  @ApiOperation({
    summary: 'Mean mass balance of the reference glaciers',
    description:
      'Mean annual and cumulative mass balance (millimetres of water equivalent, relative to ' +
      '1970) of the WGMS reference glaciers from 1970 to the latest year, with the number of ' +
      'glaciers. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The series with attribution and the database citation' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findReferenceGlaciers(): Promise<ApiResponse<ReferenceGlaciersData>> {
    const { payload, fetchedAt, stale } = await this.referenceGlaciers.getReferenceGlaciers();

    return buildProviderEnvelope(WGMS_PUBLISHER, payload.data, payload.lastUpdated, {
      fetchedAt,
      stale,
    });
  }

  @Get('sea-ice')
  @ApiOperation({
    summary: 'Daily Arctic and Antarctic sea ice extent',
    description:
      'Daily sea ice extent (million km²) of the Arctic and the Antarctic since 1978, aligned by ' +
      'calendar day, with the 1981-2010 average, the latest day, the record low, the last 90 ' +
      'days, the yearly minimum and maximum of every complete year and the September means. ' +
      'Takes no parameters.',
  })
  @ApiOkResponse({ description: 'Both hemispheres with attribution and the NSIDC citation' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findSeaIce(): Promise<ApiResponse<SeaIceData>> {
    const { payload, fetchedAt, stale } = await this.seaIce.getSeaIce();

    return buildProviderEnvelope(NSIDC_PUBLISHER, payload.data, payload.lastUpdated, {
      fetchedAt,
      stale,
    });
  }
}
