// RESPONSIBILITY: Root NestJS AppModule composing Pino logging, CoreModule, InfrastructureModule, and global runtime guards.
// FLOW: main.ts -> AppModule -> mounts global platform layers (feature role modules plug in here as implemented).

import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { LoggerModule } from 'nestjs-pino';

import { AppConfigService } from '@/core/config/app-config.service';
import { CoreModule } from '@/core/core.module';

import { InfrastructureModule } from '@/infrastructure/infrastructure.module';
import { buildPinoLoggerConfig } from '@/infrastructure/logging/pino-logger.config';
import { HttpMetricsInterceptor } from '@/infrastructure/metrics/http-metrics.interceptor';
import { RedisRateLimitGuard } from '@/infrastructure/redis/redis-rate-limit.guard';

/**
 * Modular-monolith host root module.
 * Guard execution order: JwtAuthGuard -> RolesGuard (CoreModule) -> RedisRateLimitGuard (AppModule).
 */
@Module({
  imports: [
    CoreModule,
    LoggerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) => buildPinoLoggerConfig(appConfig),
    }),
    InfrastructureModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: RedisRateLimitGuard },
    { provide: APP_INTERCEPTOR, useClass: HttpMetricsInterceptor },
  ],
})
export class AppModule {}
