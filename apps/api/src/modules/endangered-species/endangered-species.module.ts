import { Module } from '@nestjs/common';

import { SnapshotsModule } from '../../common/snapshots/snapshots.module';
import { GbifModule } from '../providers/gbif/gbif.module';
import { OwidModule } from '../providers/owid/owid.module';
import { WorldBankModule } from '../providers/world-bank/world-bank.module';

import { EndangeredSpeciesController } from './endangered-species.controller';
import { LivingPlanetIndexService } from './living-planet-index.service';
import { RedListService } from './red-list.service';
import { ThreatenedByCountryService } from './threatened-by-country.service';

@Module({
  imports: [GbifModule, WorldBankModule, OwidModule, SnapshotsModule],
  controllers: [EndangeredSpeciesController],
  providers: [RedListService, LivingPlanetIndexService, ThreatenedByCountryService],
})
export class EndangeredSpeciesModule {}
