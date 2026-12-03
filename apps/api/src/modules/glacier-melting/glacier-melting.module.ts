import { Module } from '@nestjs/common';

import { SnapshotsModule } from '../../common/snapshots/snapshots.module';
import { NsidcModule } from '../providers/nsidc/nsidc.module';
import { WgmsModule } from '../providers/wgms/wgms.module';

import { GlacierMeltingDatasetsService } from './glacier-melting-datasets.service';
import { GlacierMeltingController } from './glacier-melting.controller';
import { ReferenceGlaciersService } from './reference-glaciers.service';
import { SeaIceService } from './sea-ice.service';

@Module({
  imports: [WgmsModule, NsidcModule, SnapshotsModule],
  controllers: [GlacierMeltingController],
  providers: [GlacierMeltingDatasetsService, ReferenceGlaciersService, SeaIceService],
})
export class GlacierMeltingModule {}
