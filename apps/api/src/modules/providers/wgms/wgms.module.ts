import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';

import { OutboundHttpModule } from '../../../common/http/outbound-http.module';
import { AppConfigModule } from '../../../config/app-config.module';
import { AppConfigService } from '../../../config/app-config.service';

import { WgmsClient } from './wgms-client.service';
import { WgmsStatus } from './wgms-status';

@Module({
  imports: [
    AppConfigModule,
    OutboundHttpModule,
    CacheModule.registerAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) => ({
        ttl: appConfig.wgmsCacheTtlSeconds * 1000,
      }),
    }),
  ],
  providers: [WgmsClient, WgmsStatus],
  exports: [WgmsClient, WgmsStatus],
})
export class WgmsModule {}
