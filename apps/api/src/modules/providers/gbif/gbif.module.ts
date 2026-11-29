import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';

import { OutboundHttpModule } from '../../../common/http/outbound-http.module';
import { AppConfigModule } from '../../../config/app-config.module';
import { AppConfigService } from '../../../config/app-config.service';

import { GbifClient } from './gbif-client.service';
import { GbifStatus } from './gbif-status';

@Module({
  imports: [
    AppConfigModule,
    OutboundHttpModule,
    CacheModule.registerAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) => ({
        ttl: appConfig.gbifCacheTtlSeconds * 1000,
      }),
    }),
  ],
  providers: [GbifClient, GbifStatus],
  exports: [GbifClient, GbifStatus],
})
export class GbifModule {}
