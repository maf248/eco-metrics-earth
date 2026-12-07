import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';

import { OutboundHttpModule } from '../../../common/http/outbound-http.module';
import { AppConfigModule } from '../../../config/app-config.module';
import { AppConfigService } from '../../../config/app-config.service';

import { FAOSTAT_ZIP_LIMITS, FaostatClient } from './faostat-client.service';
import { FaostatStatus } from './faostat-status';

@Module({
  imports: [
    AppConfigModule,
    OutboundHttpModule,
    CacheModule.registerAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) => ({
        ttl: appConfig.faostatCacheTtlSeconds * 1000,
      }),
    }),
  ],
  providers: [FaostatClient, FaostatStatus, { provide: FAOSTAT_ZIP_LIMITS, useValue: {} }],
  exports: [FaostatClient, FaostatStatus],
})
export class FaostatModule {}
