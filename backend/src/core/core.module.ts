// RESPONSIBILITY: Global NestJS CoreModule registering DRY platform config, guards, filters, interceptors, resilience, and health probes.
// FLOW: Root AppModule imports CoreModule -> global providers active across all role containers.

import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { validateEnv } from '@/core/config/env.schema';
import { CoreFeatureFlagService } from '@/core/feature-flags/core-feature-flag.service';
import { ValidationExceptionFilter } from '@/core/filters/validation-exception.filter';
import { JwtAuthGuard } from '@/core/guards/jwt-auth.guard';
import { RolesGuard } from '@/core/guards/roles.guard';
import { HealthRegistryService } from '@/core/health/health-registry.service';
import { HealthController } from '@/core/health/health.controller';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';
import { RequestContextMiddleware } from '@/core/middleware/request-context.middleware';
import { CircuitBreakerService } from '@/core/resilience/circuit-breaker.service';

/**
 * Global DRY kernel module (zero business logic, zero infrastructure SDK coupling).
 * Note: InfrastructureModule sits beside CoreModule and depends one-way on CoreModule.
 */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      cache: true,
    }),
    JwtModule.register({}),
  ],
  controllers: [HealthController],
  providers: [
    AppConfigService,
    CoreFeatureFlagService,
    CircuitBreakerService,
    HealthRegistryService,
    JwtAuthGuard,
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: ValidationExceptionFilter },
  ],
  exports: [
    AppConfigService,
    CoreFeatureFlagService,
    CircuitBreakerService,
    JwtModule,
    HealthRegistryService,
    JwtAuthGuard,
  ],
})
export class CoreModule implements NestModule {
  /**
   * Binds RequestContextMiddleware across all routes to establish AsyncLocalStorage scope (Rule 57).
   */
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
