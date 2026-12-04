import { Module } from '@nestjs/common';

import { SnapshotsModule } from '../../common/snapshots/snapshots.module';
import { OwidModule } from '../providers/owid/owid.module';

import { PlasticCountriesService } from './plastic-countries.service';
import { PlasticPollutionDatasetsService } from './plastic-pollution-datasets.service';
import { PlasticPollutionController } from './plastic-pollution.controller';

@Module({
  imports: [OwidModule, SnapshotsModule],
  controllers: [PlasticPollutionController],
  providers: [PlasticPollutionDatasetsService, PlasticCountriesService],
})
export class PlasticPollutionModule {}
