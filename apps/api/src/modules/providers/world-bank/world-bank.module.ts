import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';

import { OutboundHttpModule } from '../../../common/http/outbound-http.module';
import { AppConfigModule } from '../../../config/app-config.module';
import { AppConfigService } from '../../../config/app-config.service';

import { WorldBankClient } from './world-bank-client.service';
import { WorldBankStatus } from './world-bank-status';

@Module({
  imports: [
    AppConfigModule,
    OutboundHttpModule,
    CacheModule.registerAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) => ({
        ttl: appConfig.worldBankCacheTtlSeconds * 1000,
      }),
    }),
  ],
  providers: [WorldBankClient, WorldBankStatus],
  exports: [WorldBankClient, WorldBankStatus],
})
export class WorldBankModule {}
