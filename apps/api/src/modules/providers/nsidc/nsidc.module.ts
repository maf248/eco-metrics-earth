import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';

import { OutboundHttpModule } from '../../../common/http/outbound-http.module';
import { AppConfigModule } from '../../../config/app-config.module';
import { AppConfigService } from '../../../config/app-config.service';

import { NsidcClient } from './nsidc-client.service';
import { NsidcStatus } from './nsidc-status';

@Module({
  imports: [
    AppConfigModule,
    OutboundHttpModule,
    CacheModule.registerAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) => ({
        ttl: appConfig.nsidcCacheTtlSeconds * 1000,
      }),
    }),
  ],
  providers: [NsidcClient, NsidcStatus],
  exports: [NsidcClient, NsidcStatus],
})
export class NsidcModule {}
