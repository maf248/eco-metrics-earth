import { Controller, Get } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type {
  ApiResponse,
  ForestCompositionData,
  ForestExpansionData,
  MangrovesData,
  RestorationData,
} from '@eco-metrics/shared';

import { buildProviderEnvelope } from '../../common/envelope/provider-envelope';
import { FAOSTAT_PUBLISHER } from '../../common/publishers/publishers';
import { buildOwidEnvelope } from '../providers/owid/owid-envelope';

import { ForestCompositionService } from './forest-composition.service';
import { ForestExpansionService } from './forest-expansion.service';
import { ReforestationDatasetsService } from './reforestation-datasets.service';

const BAD_GATEWAY = 'The data provider is unavailable or returned invalid data';

/**
 * One endpoint per section: `forest-composition` (FAOSTAT) and `forest-expansion` (Our World in
 * Data) are live, each with its own snapshot and `502`; `restoration` and `mangroves` are bundled
 * files that never call a provider. One failing never takes the others down. None takes
 * parameters.
 */
@ApiTags('Reforestation')
@Controller('reforestation')
export class ReforestationController {
  constructor(
    private readonly composition: ForestCompositionService,
    private readonly expansion: ForestExpansionService,
    private readonly datasets: ReforestationDatasetsService,
  ) {}

  @Get('forest-composition')
  @ApiOperation({
    summary: 'Planted and naturally regenerating forest by country',
    description:
      'Planted forest and naturally regenerating forest area in hectares for the World and every ' +
      'country from 1990 (FAOSTAT, Land Use domain). A year has both values or neither. Takes no ' +
      'parameters.',
  })
  @ApiOkResponse({ description: 'The entities with attribution and the FAOSTAT citation' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findForestComposition(): Promise<ApiResponse<ForestCompositionData>> {
    const { payload, fetchedAt, stale } = await this.composition.getForestComposition();

    return buildProviderEnvelope(FAOSTAT_PUBLISHER, payload.data, payload.lastUpdated, {
      fetchedAt,
      stale,
    });
  }

  @Get('forest-expansion')
  @ApiOperation({
    summary: 'Forest expansion, afforestation and deforestation by country and period',
    description:
      'Annual forest expansion, afforestation and deforestation in hectares per year of the ' +
      'countries that reported to the FAO Global Forest Resources Assessment 2025, for its five ' +
      'reporting periods (through Our World in Data). There is no World total. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The countries with attribution and the FAO citation' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findForestExpansion(): Promise<ApiResponse<ForestExpansionData>> {
    const { payload, fetchedAt, stale } = await this.expansion.getForestExpansion();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('restoration')
  @ApiOperation({
    summary: 'Restoration pledges, potential and net tree cover change',
    description:
      'Figures cited from reports and papers (FAO assessment, UNEP restoration pledges, ' +
      'regeneration potential, forest carbon, recovery, plantations, tree count) and the net ' +
      'tree cover change 2000 to 2020 by country (Potapov et al.), bundled with the API. Takes no ' +
      'parameters.',
  })
  @ApiOkResponse({ description: 'The cited figures and the dataset, each with its origin' })
  findRestoration(): ApiResponse<RestorationData> {
    return this.datasets.getRestoration();
  }

  @Get('mangroves')
  @ApiOperation({
    summary: 'Mangrove extent, gain and loss',
    description:
      'Mangrove extent, gain and loss in square kilometres from 1985 for the World and every ' +
      'country with mangroves, and the restorable area of the World (Global Mangrove Watch, ' +
      'bundled with the API). Takes no parameters.',
  })
  @ApiOkResponse({
    description: 'The entities with attribution and the Global Mangrove Watch citation',
  })
  findMangroves(): ApiResponse<MangrovesData> {
    return this.datasets.getMangroves();
  }
}
