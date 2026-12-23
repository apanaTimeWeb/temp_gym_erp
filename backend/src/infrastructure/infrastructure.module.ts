// RESPONSIBILITY: Global NestJS InfrastructureModule wiring runtime DB, Redis, BullMQ, S3, encryption, metrics, and outbox.
// FLOW: AppModule imports CoreModule + InfrastructureModule -> registers readiness checks on HealthController.

import { Global, Module, OnModuleInit } from '@nestjs/common';

import { HealthController } from '@/core/health/health.controller';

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
    private readonly healthController: HealthController,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly redisClient: RedisClientService,
  ) {}

  /**
   * Wires MASTER_DB and Redis readiness probes into Core HealthController (Rule 68).
   */
  onModuleInit(): void {
    this.healthController.registerCheck('master_db', () => this.masterDb.checkHealth());
    this.healthController.registerCheck('redis', () => this.redisClient.checkHealth());
  }
}
