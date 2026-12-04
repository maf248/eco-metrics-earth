import { Controller, Get } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type {
  ApiResponse,
  PlasticCountriesData,
  PlasticLeakageData,
  PlasticOutlookData,
  PlasticWasteData,
  PlasticsUseData,
} from '@eco-metrics/shared';

import { buildOwidEnvelope } from '../providers/owid/owid-envelope';

import { PlasticCountriesService } from './plastic-countries.service';
import { PlasticPollutionDatasetsService } from './plastic-pollution-datasets.service';

const BAD_GATEWAY = 'The data provider is unavailable or returned invalid data';

/**
 * One endpoint per section: `countries` reads Our World in Data (its own snapshot and `502`) and
 * the four OECD ones (`plastics-use`, `waste`, `leakage`, `outlook`) are slices of a bundled file
 * that never call a provider. One failing never takes the others down. None takes parameters.
 */
@ApiTags('Plastic Pollution')
@Controller('plastic-pollution')
export class PlasticPollutionController {
  constructor(
    private readonly datasets: PlasticPollutionDatasetsService,
    private readonly countries: PlasticCountriesService,
  ) {}

  @Get('plastics-use')
  @ApiOperation({
    summary: 'World plastics use by year and application',
    description:
      'World plastics use 1990 to 2019 in millions of tonnes, split into primary and recycled ' +
      '(secondary) plastic, and the use of each of the 13 applications (OECD Global Plastics ' +
      'Outlook, bundled with the API). The OECD publishes no regional breakdown of the use by ' +
      'application. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The series with attribution and the OECD citation' })
  getPlasticsUse(): ApiResponse<PlasticsUseData> {
    return this.datasets.getPlasticsUse();
  }

  @Get('waste')
  @ApiOperation({
    summary: 'Plastic waste by end-of-life fate',
    description:
      'Plastic waste 2000 to 2019 in millions of tonnes by fate (recycled, incinerated, ' +
      'landfilled, mismanaged or littered) for the world (the sum of the regions) and the 15 ' +
      'OECD regions (bundled with the API). Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The series with attribution and the OECD citation' })
  getWaste(): ApiResponse<PlasticWasteData> {
    return this.datasets.getWaste();
  }

  @Get('leakage')
  @ApiOperation({
    summary: 'Plastic leakage into nature, rivers and the ocean',
    description:
      'Plastic leaked to rivers, lakes and the ocean and the stock accumulated there, 2000 to ' +
      '2019 in millions of tonnes, for the world and the 15 OECD regions; the macroplastic and ' +
      'microplastic leakage to the environment in 2019; and two cited figures (the Great Pacific ' +
      'Garbage Patch and floating plastic). Bundled with the API. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The series, the cited figures and their attribution' })
  getLeakage(): ApiResponse<PlasticLeakageData> {
    return this.datasets.getLeakage();
  }

  @Get('countries')
  @ApiOperation({
    summary: 'Plastic pollution by country in 2020',
    description:
      'Total plastic pollution (tonnes), pollution per person and plastic waste per person ' +
      '(kilograms) of the world and every country in 2020 (Cottom et al. 2024 through Our World ' +
      'in Data), with the cited share burned in the open. Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The entities with attribution and the Cottom et al. citation' })
  @ApiBadGatewayResponse({ description: BAD_GATEWAY })
  async findCountries(): Promise<ApiResponse<PlasticCountriesData>> {
    const { payload, fetchedAt, stale } = await this.countries.getCountries();

    return buildOwidEnvelope(payload.data, payload.lastUpdated, { fetchedAt, stale });
  }

  @Get('outlook')
  @ApiOperation({
    summary: 'Plastic pollution scenarios to 2060',
    description:
      'The OECD projections 2019 to 2060 of plastic waste, leakage to the environment, plastic ' +
      'accumulated in the ocean and plastics use for the Baseline, Regional Action and Global ' +
      'Ambition scenarios, for the world (bundled with the API). Takes no parameters.',
  })
  @ApiOkResponse({ description: 'The three scenarios with attribution and the OECD citation' })
  getOutlook(): ApiResponse<PlasticOutlookData> {
    return this.datasets.getOutlook();
  }
}
