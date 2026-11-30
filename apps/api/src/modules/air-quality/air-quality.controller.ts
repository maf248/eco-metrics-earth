import { Controller, Get } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type {
  AirEmissionsData,
  ApiResponse,
  LifeExpectancyData,
  Pm25Data,
  Pm25ExposureData,
  Pm25SourcesData,
} from '@eco-metrics/shared';

import { buildOwidEnvelope } from '../providers/owid/owid-envelope';

import { AirEmissionsService } from './air-emissions.service';
import { AirQualityDatasetsService } from './air-quality-datasets.service';
import { Pm25Service } from './pm25.service';

const BAD_GATEWAY = 'The data provider is unavailable or returned invalid data';

/**
 * One endpoint per section: the live ones have their own snapshot, freshness and `502`, and the
 * static ones never call a provider. None takes parameters.
 */
@ApiTags('Air Quality')
@Controller('air-quality')
export class AirQualityController {
  constructor(
    private readonly pm25: Pm25Service,
    private readonly emissions: AirEmissionsService,
    private readonly datasets: AirQualityDatasetsService,
  ) {}

  @Get('pm25')
  @ApiOperation({
    summary: 'Annual PM2.5 of every place and the world',
    description:
      'Population-weighted annual concentration of fine particles (PM2.5) in µg/m³ since 1998 ' +
      'for every place plus World, year-aligned (SatPM, republished by Our World in Data). ' +
      'Estimated from satellites, models and monitors, natural dust included. A missing value is ' +
      'null, never zero. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'PM2.5 for every place and World, with attribution and credit' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findPm25(): Promise<ApiResponse<Pm25Data>> {
    const { payload, fetchedAt, stale } = await this.pm25.getPm25();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('emissions')
  @ApiOperation({
    summary: 'Emissions of air pollutants of every country and the world',
    description:
      'Annual emissions of sulfur dioxide, nitrogen oxides, black carbon and ammonia since 1950, ' +
      'in thousand tonnes with three significant digits, for every country, World and the ' +
      'European Union (CEDS, republished by Our World in Data). A missing value is null, never ' +
      'zero. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'Emissions for every country and World, with attribution' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findEmissions(): Promise<ApiResponse<AirEmissionsData>> {
    const { payload, fetchedAt, stale } = await this.emissions.getEmissions();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('life-expectancy')
  @ApiOperation({
    summary: 'Years of life lost to air pollution in every place and the world',
    description:
      'Years of life lost to PM2.5 from human activity above the WHO guideline (AQLI Annual ' +
      'Update 2025, bundled with the API), 1998 to 2023, with the population that weights the ' +
      'World average. Takes no parameters and calls no external service.',
  })
  @ApiOkResponse({ description: 'Years of life lost for every place and World, with attribution' })
  findLifeExpectancy(): ApiResponse<LifeExpectancyData> {
    return this.datasets.getLifeExpectancy();
  }

  @Get('exposure')
  @ApiOperation({
    summary: 'Share of the world exposed to PM2.5 above the WHO guideline',
    description:
      'Percentage of the world population at or above 5 µg/m³ (the WHO guideline) and 35 µg/m³ ' +
      'every year since 1998 (SatPM, bundled with the API). Takes no parameters and calls no ' +
      'external service.',
  })
  @ApiOkResponse({ description: 'World shares by year, with attribution' })
  findExposure(): ApiResponse<Pm25ExposureData> {
    return this.datasets.getExposure();
  }

  @Get('sources')
  @ApiOperation({
    summary: 'Sources of PM2.5 in every country and the world',
    description:
      'Share of PM2.5 by source group in 2017 (McDuffie et al. 2021, bundled with the API). ' +
      'Takes no parameters and calls no external service.',
  })
  @ApiOkResponse({ description: 'Shares by source for every country and World, with attribution' })
  findSources(): ApiResponse<Pm25SourcesData> {
    return this.datasets.getSources();
  }
}
