import { Controller, Get } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type {
  ApiResponse,
  LivingPlanetIndexData,
  RedListData,
  ThreatenedByCountryData,
} from '@eco-metrics/shared';

import { buildProviderEnvelope } from '../../common/envelope/provider-envelope';
import { GBIF_PUBLISHER, WORLD_BANK_PUBLISHER } from '../../common/publishers/publishers';
import { buildOwidEnvelope } from '../providers/owid/owid-envelope';

import { LivingPlanetIndexService } from './living-planet-index.service';
import { RedListService } from './red-list.service';
import { ThreatenedByCountryService } from './threatened-by-country.service';

const BAD_GATEWAY = 'The data provider is unavailable or returned invalid data';

/**
 * One endpoint per section: each has its own provider, `meta.source`, snapshot and `502`, so one
 * provider failing never takes the others down. None takes parameters.
 */
@ApiTags('Endangered Species')
@Controller('endangered-species')
export class EndangeredSpeciesController {
  constructor(
    private readonly redList: RedListService,
    private readonly livingPlanetIndex: LivingPlanetIndexService,
    private readonly threatenedByCountry: ThreatenedByCountryService,
  ) {}

  @Get('red-list')
  @ApiOperation({
    summary: 'IUCN Red List species counts',
    description:
      'Number of species assessed per IUCN Red List category (LC, NT, VU, EN, CR, EW, EX, DD), ' +
      'overall and for eight taxonomic groups, read from the Red List checklist the IUCN ' +
      'publishes on GBIF. Counts only: no total and no percentage. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The counts with attribution and the upstream credit' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findRedList(): Promise<ApiResponse<RedListData>> {
    const { payload, fetchedAt, stale } = await this.redList.getRedList();

    return buildProviderEnvelope(GBIF_PUBLISHER, payload.data, payload.lastUpdated, {
      fetchedAt,
      stale,
    });
  }

  @Get('living-planet-index')
  @ApiOperation({
    summary: 'Living Planet Index',
    description:
      'The Living Planet Index (average change in the relative abundance of monitored vertebrate ' +
      'populations, 1970 = 1) of the World and five regions, with the confidence interval of ' +
      'each. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The aligned estimates with attribution and the upstream credit' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findLivingPlanetIndex(): Promise<ApiResponse<LivingPlanetIndexData>> {
    const { payload, fetchedAt, stale } = await this.livingPlanetIndex.getLivingPlanetIndex();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('threatened-by-country')
  @ApiOperation({
    summary: 'Threatened species by country',
    description:
      'Number of threatened species (critically endangered, endangered and vulnerable) per ' +
      'country for 2022: mammals, birds, fish and higher plants, as reported (`null` when not ' +
      'reported). Countries only, sorted by name, with no total. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The reported counts with attribution and the upstream credit' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findThreatenedByCountry(): Promise<ApiResponse<ThreatenedByCountryData>> {
    const { payload, fetchedAt, stale } = await this.threatenedByCountry.getThreatenedByCountry();

    return buildProviderEnvelope(WORLD_BANK_PUBLISHER, payload.data, payload.lastUpdated, {
      fetchedAt,
      stale,
    });
  }
}
