import { Module } from '@nestjs/common';

import { SnapshotsModule } from '../../common/snapshots/snapshots.module';
import { OwidModule } from '../providers/owid/owid.module';

import { AirEmissionsService } from './air-emissions.service';
import { AirQualityDatasetsService } from './air-quality-datasets.service';
import { AirQualityController } from './air-quality.controller';
import { Pm25Service } from './pm25.service';

@Module({
  imports: [OwidModule, SnapshotsModule],
  controllers: [AirQualityController],
  providers: [Pm25Service, AirEmissionsService, AirQualityDatasetsService],
})
export class AirQualityModule {}
