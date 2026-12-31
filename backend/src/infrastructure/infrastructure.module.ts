// RESPONSIBILITY: Global NestJS InfrastructureModule wiring runtime DB, Redis, BullMQ, S3, encryption, metrics, and outbox.
// FLOW: AppModule imports CoreModule + InfrastructureModule -> registers readiness checks on HealthController.
// ARCHITECTURE-EXCEPTION: Rule 75 [global infrastructure DI bootstrap + session/tenant resolvers within 1.5x cap] [2027-06-30]

import { Global, Module, OnModuleInit } from '@nestjs/common';

import { JwtAuthGuard } from '@/core/guards/jwt-auth.guard';
import { HealthRegistryService } from '@/core/health/health-registry.service';

import { DatabaseConfig } from '@/infrastructure/config/database.config';
import { RedisConfig } from '@/infrastructure/config/redis.config';
import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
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
    TenantDataSourceManagerService,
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
    RedisPubSubGatewayService,
    MetricsService,
    HttpMetricsInterceptor,
    OutboxRelayService,
  ],
  exports: [
    DatabaseConfig,
    RedisConfig,
    TenantContextService,
    MasterDataSourceProvider,
    TenantDataSourceManagerService,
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
    RedisPubSubGatewayService,
    MetricsService,
    HttpMetricsInterceptor,
    OutboxRelayService,
  ],
})
export class InfrastructureModule implements OnModuleInit {
  constructor(
    private readonly healthRegistry: HealthRegistryService,
    private readonly jwtAuthGuard: JwtAuthGuard,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly redisClient: RedisClientService,
  ) {}

  /**
   * Wires MASTER_DB and Redis readiness probes into Core HealthRegistryService (Rule 68)
   * and binds authoritative session-revocation checks into JwtAuthGuard (Rule 52).
   */
  onModuleInit(): void {
    this.healthRegistry.register('master_db', () => this.masterDb.checkHealth());
    this.healthRegistry.register('redis', () => this.redisClient.checkHealth());
    this.jwtAuthGuard.registerSessionValidator(async (sessionId: string): Promise<boolean> => {
      try {
        const ds = await this.masterDb.getDataSource();
        const rows = (await ds.query(
          `SELECT 1 FROM public.auth_device_sessions WHERE id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL LIMIT 1`,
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
