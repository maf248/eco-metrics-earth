import { Module } from '@nestjs/common';

import { SnapshotsModule } from '../../common/snapshots/snapshots.module';
import { FaostatModule } from '../providers/faostat/faostat.module';
import { OwidModule } from '../providers/owid/owid.module';

import { ForestCompositionService } from './forest-composition.service';
import { ForestExpansionService } from './forest-expansion.service';
import {
  DEFAULT_REFORESTATION_DATA_DIR,
  REFORESTATION_DATA_DIR,
  ReforestationDatasetsService,
} from './reforestation-datasets.service';
import { ReforestationController } from './reforestation.controller';

@Module({
  imports: [OwidModule, FaostatModule, SnapshotsModule],
  controllers: [ReforestationController],
  providers: [
    { provide: REFORESTATION_DATA_DIR, useValue: DEFAULT_REFORESTATION_DATA_DIR },
    ReforestationDatasetsService,
    ForestCompositionService,
    ForestExpansionService,
  ],
})
export class ReforestationModule {}
