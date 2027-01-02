// RESPONSIBILITY: Root NestJS AppModule composing Pino logging, CoreModule, InfrastructureModule, DB registries, and role modules.
// FLOW: main.ts -> AppModule -> registers host DB schemas before onModuleInit -> mounts all active role modules.

import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { LoggerModule } from 'nestjs-pino';

import { AppConfigService } from '@/core/config/app-config.service';
import { CoreModule } from '@/core/core.module';

import { DatabaseConfig } from '@/infrastructure/config/database.config';
import { InfrastructureModule } from '@/infrastructure/infrastructure.module';
import { buildPinoLoggerConfig } from '@/infrastructure/logging/pino-logger.config';
import { HttpMetricsInterceptor } from '@/infrastructure/metrics/http-metrics.interceptor';
import { RedisRateLimitGuard } from '@/infrastructure/redis/redis-rate-limit.guard';

import { MASTER_HOST_ENTITIES } from '@/database/master-entities.registry';
import { MASTER_RUNTIME_MIGRATIONS } from '@/database/master-runtime-migrations.registry';
import { TENANT_HOST_ENTITIES } from '@/database/tenant-entities.registry';
import { TENANT_RUNTIME_MIGRATIONS } from '@/database/tenant-runtime-migrations.registry';

import { BackendAdminModule } from '@/backend-admin/backend-admin.module';
import { BackendAuthModule } from '@/backend-auth/backend-auth.module';
import { BackendManagerModule } from '@/backend-manager/backend-manager.module';
import { BackendMemberModule } from '@/backend-member/backend-member.module';
import { BackendPublicModule } from '@/backend-public/backend-public.module';
import { BackendSuperadminModule } from '@/backend-superadmin/backend-superadmin.module';
import { BackendTrainerModule } from '@/backend-trainer/backend-trainer.module';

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
    BackendPublicModule,
    BackendAuthModule,
    BackendSuperadminModule,
    BackendAdminModule,
    BackendManagerModule,
    BackendTrainerModule,
    BackendMemberModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: RedisRateLimitGuard },
    { provide: APP_INTERCEPTOR, useClass: HttpMetricsInterceptor },
  ],
})
export class AppModule {
  constructor(databaseConfig: DatabaseConfig) {
    databaseConfig.registerMasterSchema([...MASTER_HOST_ENTITIES], [...MASTER_RUNTIME_MIGRATIONS]);
    databaseConfig.registerTenantSchema([...TENANT_HOST_ENTITIES], [...TENANT_RUNTIME_MIGRATIONS]);
  }
}
