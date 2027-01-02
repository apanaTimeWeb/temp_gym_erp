// RESPONSIBILITY: Global NestJS InfrastructureModule wiring runtime DB, Redis, BullMQ, S3, encryption, metrics, and outbox.
// FLOW: AppModule imports CoreModule + InfrastructureModule -> registers readiness checks on HealthController.
// ARCHITECTURE-EXCEPTION: Rule 75 [global infrastructure DI bootstrap + session/tenant resolvers within 1.5x cap] [2027-06-30]

import { Global, Module, OnModuleInit } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { JwtAuthGuard } from '@/core/guards/jwt-auth.guard';
import { HealthRegistryService } from '@/core/health/health-registry.service';
import { registerHttpCompletionListener } from '@/core/middleware/request-context-storage';

import { DatabaseConfig } from '@/infrastructure/config/database.config';
import { RedisConfig } from '@/infrastructure/config/redis.config';
import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDatabaseProvisionerService } from '@/infrastructure/database/tenant-database-provisioner.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { EmailDeliveryService } from '@/infrastructure/email/email-delivery.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { TenantPermissionOverrideGuard } from '@/infrastructure/guards/tenant-permission-override.guard';
import { HttpMetricsInterceptor } from '@/infrastructure/metrics/http-metrics.interceptor';
import { MetricsController } from '@/infrastructure/metrics/metrics.controller';
import { MetricsService } from '@/infrastructure/metrics/metrics.service';
import { BullmqQueueService } from '@/infrastructure/queues/bullmq-queue.service';
import { RedisPubSubGatewayService } from '@/infrastructure/realtime/redis-pubsub-gateway.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';
import { RedisClientService } from '@/infrastructure/redis/redis-client.service';
import { RedisDistributedLockService } from '@/infrastructure/redis/redis-distributed-lock.service';
import { RedisRateLimitGuard } from '@/infrastructure/redis/redis-rate-limit.guard';
import { RedisStreamPublisherService } from '@/infrastructure/redis/redis-stream-publisher.service';
import { S3StorageService } from '@/infrastructure/storage/s3-storage.service';
import { OutboxRelayWorkerService } from '@/infrastructure/workflows/outbox-relay-worker.service';
import { OutboxRelayService } from '@/infrastructure/workflows/outbox-relay.service';

/**
 * Global DRY runtime infrastructure module (one-way dependency: InfrastructureModule -> CoreModule).
 * Contains zero domain business logic; exposes platform adapters strictly via DI.
 */
@Global()
@Module({
  controllers: [MetricsController],
  providers: [
    DatabaseConfig,
    RedisConfig,
    TenantContextService,
    MasterDataSourceProvider,
    TenantDatabaseProvisionerService,
    TenantDataSourceManagerService,
    TenantPermissionOverrideGuard,
    { provide: APP_GUARD, useExisting: TenantPermissionOverrideGuard },
    UnitOfWorkService,
    RedisClientService,
    RedisDistributedLockService,
    RedisCacheService,
    RedisRateLimitGuard,
    RedisStreamPublisherService,
    IdempotencyService,
    BullmqQueueService,
    AesEncryptionService,
    S3StorageService,
    EmailDeliveryService,
    RedisPubSubGatewayService,
    MetricsService,
    HttpMetricsInterceptor,
    OutboxRelayService,
    OutboxRelayWorkerService,
  ],
  exports: [
    DatabaseConfig,
    RedisConfig,
    TenantContextService,
    MasterDataSourceProvider,
    TenantDatabaseProvisionerService,
    TenantDataSourceManagerService,
    TenantPermissionOverrideGuard,
    UnitOfWorkService,
    RedisClientService,
    RedisDistributedLockService,
    RedisCacheService,
    RedisRateLimitGuard,
    RedisStreamPublisherService,
    IdempotencyService,
    BullmqQueueService,
    AesEncryptionService,
    S3StorageService,
    EmailDeliveryService,
    RedisPubSubGatewayService,
    MetricsService,
    HttpMetricsInterceptor,
    OutboxRelayService,
    OutboxRelayWorkerService,
  ],
})
export class InfrastructureModule implements OnModuleInit {
  constructor(
    private readonly healthRegistry: HealthRegistryService,
    private readonly jwtAuthGuard: JwtAuthGuard,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly redisClient: RedisClientService,
    private readonly metricsService: MetricsService,
  ) {}

  /**
   * Wires MASTER_DB and Redis readiness probes into Core HealthRegistryService (Rule 68),
   * hooks HTTP completion telemetry for accurate 4xx/5xx Prometheus metrics (Rule 32, BUG-0315),
   * and binds authoritative session-revocation checks into JwtAuthGuard (Rule 52).
   */
  onModuleInit(): void {
    this.healthRegistry.register('master_db', () => this.masterDb.checkHealth());
    this.healthRegistry.register('redis', () => this.redisClient.checkHealth());
    registerHttpCompletionListener((event) => {
      this.metricsService.recordHttpRequest(
        event.method,
        event.route,
        String(event.statusCode),
        event.durationMs,
      );
    });
    this.jwtAuthGuard.registerSessionValidator(async (sessionId: string, payload?: { gymId?: string; role?: string; permVersion?: number; impersonatedBy?: string }): Promise<boolean> => {
      try {
        const ds = await this.masterDb.getDataSource();
        if (payload?.gymId && !payload.impersonatedBy) {
          const permVersion = typeof payload.permVersion === 'number' ? payload.permVersion : 0;
          const rows = (await ds.query(
            `SELECT 1
             FROM public.auth_device_sessions s
             INNER JOIN public.users u
               ON u.id = s.user_id
             INNER JOIN public.auth_user_tenant_memberships m
               ON m.user_id = s.user_id
              AND m.gym_id = $2::uuid
              AND m.role::text = $3
              AND m.is_active = true
              AND m.deleted_at IS NULL
              AND m.perm_version = $4::int
             WHERE s.id = $1::uuid
               AND s.revoked_at IS NULL
               AND s.deleted_at IS NULL
               AND u.is_active = true
               AND u.deleted_at IS NULL
             LIMIT 1`,
            [sessionId, payload.gymId, payload.role ?? '', permVersion],
          )) as unknown[];
          return Array.isArray(rows) && rows.length > 0;
        }
        const rows = (await ds.query(
          `SELECT 1
           FROM public.auth_device_sessions s
           INNER JOIN public.users u
             ON u.id = s.user_id
           WHERE s.id = $1::uuid
             AND s.revoked_at IS NULL
             AND s.deleted_at IS NULL
             AND u.is_active = true
             AND u.deleted_at IS NULL
           LIMIT 1`,
          [sessionId],
        )) as unknown[];
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    });
    this.jwtAuthGuard.registerTenantDbResolver(
      async (gymId: string, allowInactiveStatus = false): Promise<string | undefined> => {
        try {
          const ds = await this.masterDb.getDataSource();
          const sql = allowInactiveStatus
            ? `SELECT db_name FROM public.platform_gyms WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`
            : `SELECT db_name FROM public.platform_gyms WHERE id = $1::uuid AND deleted_at IS NULL AND access_status = 'ACTIVE' AND subscription_state IN ('ACTIVE', 'TRIAL') LIMIT 1`;
          const rows = (await ds.query(sql, [gymId])) as Array<{ db_name?: unknown }>;
          const dbName = rows[0]?.db_name;
          return typeof dbName === 'string' && /^[a-z][a-z0-9_]{2,62}$/.test(dbName)
            ? dbName
            : undefined;
        } catch {
          return undefined;
        }
      },
    );
  }
}
