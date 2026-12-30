import { Controller, Get } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type {
  ApiResponse,
  BurnedAreaData,
  BurnedAreaToDateData,
  BurnedLandCoverData,
  WildfireEmissionsData,
} from '@eco-metrics/shared';

import { buildOwidEnvelope } from '../providers/owid/owid-envelope';

import { BurnedAreaService } from './burned-area.service';
import { BurnedLandCoverService } from './burned-land-cover.service';
import { WildfireEmissionsService } from './wildfire-emissions.service';
import { YearToDateService } from './year-to-date.service';

const BAD_GATEWAY = 'The data provider is unavailable or returned invalid data';

/**
 * One endpoint per section: each has its own snapshot, freshness and `502`, so one failing never
 * changes the others' responses. None takes parameters.
 */
@ApiTags('Wildfires')
@Controller('wildfires')
export class WildfiresController {
  constructor(
    private readonly burnedArea: BurnedAreaService,
    private readonly yearToDate: YearToDateService,
    private readonly landCover: BurnedLandCoverService,
    private readonly emissions: WildfireEmissionsService,
  ) {}

  @Get('burned-area')
  @ApiOperation({
    summary: 'Area burned per year in every country and the world',
    description:
      'Hectares burned and share of the land area, per complete year since 2012, for every country ' +
      'plus World (Global Wildfire Information System, republished by Our World in Data). The year ' +
      'in progress is left out. A missing value is null, never zero. Takes no parameters.',
  })
  @ApiOkResponse({
    description: 'Burned area for every country and World, with attribution and credit',
  })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findBurnedArea(): Promise<ApiResponse<BurnedAreaData>> {
    const { payload, fetchedAt, stale } = await this.burnedArea.getBurnedArea();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('year-to-date')
  @ApiOperation({
    summary: 'Area burned so far this year, week by week',
    description:
      'Cumulative hectares burned by week for the latest year and the year before, with the lowest ' +
      'and highest value of all earlier years at each week, for every country plus World (Global ' +
      'Wildfire Information System, republished by Our World in Data). Takes no parameters.',
  })
  @ApiOkResponse({ description: 'Cumulative burned area by week for every country and World' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findYearToDate(): Promise<ApiResponse<BurnedAreaToDateData>> {
    const { payload, fetchedAt, stale } = await this.yearToDate.getYearToDate();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('land-cover')
  @ApiOperation({
    summary: 'Area burned in the world by type of land',
    description:
      'Hectares burned per year since 2002 in savannas, shrublands and grasslands, forests, ' +
      'croplands and other land, for World only. It comes from another satellite product than the ' +
      'other wildfire endpoints, so its totals are not comparable with theirs. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'Burned area of the world by type of land' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findLandCover(): Promise<ApiResponse<BurnedLandCoverData>> {
    const { payload, fetchedAt, stale } = await this.landCover.getLandCover();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('emissions')
  @ApiOperation({
    summary: 'CO2 released by wildfires in every country and the world',
    description:
      'Tonnes of CO2 released by fires, per complete year since 2003, for every country plus World ' +
      '(Global Wildfire Information System, republished by Our World in Data). The year in progress ' +
      'is left out. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'CO2 from wildfires for every country and World' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findEmissions(): Promise<ApiResponse<WildfireEmissionsData>> {
    const { payload, fetchedAt, stale } = await this.emissions.getEmissions();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }
}
