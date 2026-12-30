import { Module } from '@nestjs/common';

import { SnapshotsModule } from '../../common/snapshots/snapshots.module';
import { OwidModule } from '../providers/owid/owid.module';

import { BurnedAreaService } from './burned-area.service';
import { BurnedLandCoverService } from './burned-land-cover.service';
import { WildfireEmissionsService } from './wildfire-emissions.service';
import { WildfiresController } from './wildfires.controller';
import { YearToDateService } from './year-to-date.service';

@Module({
  imports: [OwidModule, SnapshotsModule],
  controllers: [WildfiresController],
  providers: [
    BurnedAreaService,
    YearToDateService,
    BurnedLandCoverService,
    WildfireEmissionsService,
  ],
})
export class WildfiresModule {}
