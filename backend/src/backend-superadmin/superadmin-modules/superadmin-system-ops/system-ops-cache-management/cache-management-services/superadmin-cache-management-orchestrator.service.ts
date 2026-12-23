// RESPONSIBILITY: Command orchestrator executing safe SCAN+UNLINK cache flushes with durable PG idempotency (Rules 8A.1, 75, 103, 106, 113).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> Redis SCAN+UNLINK -> UnitOfWork(outbox + audit).

import { HttpStatus, Injectable } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import {
  CACHE_LIMITS,
  SUPERADMIN_CACHE_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';
import {
  buildTenantCachePattern,
  normalizeTenantIds,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-domain/superadmin-cache-management.domain';
import {
  SuperadminCacheRedisUnavailableException,
  SuperadminCacheTenantNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-exceptions/superadmin-cache-management.exceptions';
import { SuperadminCacheManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-read.repository';
import { SuperadminCacheManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-write.repository';

import type { SuperadminCacheFlushTenantDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-dto/superadmin-cache-management.dto';
import type { IdempotentCacheResult } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-types/superadmin-cache-management.types';
import type Redis from 'ioredis';

/** Orchestrates scoped cache:* invalidation — NEVER runs FLUSHALL/FLUSHDB and NEVER fakes offline success. */
@Injectable()
export class SuperadminCacheManagementOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly redisClient: RedisClientService,
    private readonly readRepo: SuperadminCacheManagementReadRepository,
    private readonly writeRepo: SuperadminCacheManagementWriteRepository,
  ) {}

  private async unlinkByPattern(client: Redis, pattern: string): Promise<number> {
    let cursor = '0';
    let removed = 0;
    for (let i = 0; i < CACHE_LIMITS.MAX_SCAN_ITERATIONS; i += 1) {
      const [nextCursor, keys] = await client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        CACHE_LIMITS.SCAN_BATCH_SIZE,
      );
      if (keys.length > 0) {
        removed += await client.unlink(...keys);
      }
      cursor = nextCursor;
      if (cursor === '0') break;
    }
    return removed;
  }

  private async requireRedisClient(): Promise<Redis> {
    try {
      const client = await this.redisClient.getClient();
      if (!client) throw new SuperadminCacheRedisUnavailableException();
      return client;
    } catch (err) {
      if (err instanceof SuperadminCacheRedisUnavailableException) throw err;
      throw new SuperadminCacheRedisUnavailableException();
    }
  }

  /** Safely unlinks cache:* keys across all tenants (preserves locks, queues, streams, and rate limits). */
  async flushGlobalCache(idempotencyKey: string | undefined): Promise<IdempotentCacheResult<null>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/infrastructure/redis/flush-global',
        idempotencyKey,
        payload: { scope: 'GLOBAL_CACHE_PREFIX' },
      },
      async () => {
        const client = await this.requireRedisClient();
        let keysRemoved = 0;
        try {
          keysRemoved = await this.unlinkByPattern(client, `${CACHE_LIMITS.KEY_PREFIX}*`);
        } catch {
          throw new SuperadminCacheRedisUnavailableException();
        }
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_CACHE_EVENTS.GLOBAL_FLUSHED,
            entityId: generateUuidV4(),
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { scope: 'GLOBAL_CACHE_PREFIX', keysRemoved },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Global cache cleared successfully.',
            data: null,
            requestId,
          },
        };
      },
    );
  }

  /** Safely unlinks cache:*:{tenantId}:* keys for verified active gyms only. */
  async flushTenantCache(
    dto: SuperadminCacheFlushTenantDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentCacheResult<null>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const tenantIds = normalizeTenantIds(dto.tenantIds);

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/infrastructure/redis/flush-tenant',
        idempotencyKey,
        payload: { tenantIds },
      },
      async () => {
        const existing = await this.readRepo.findExistingActiveTenantIds(tenantIds);
        if (existing.length !== tenantIds.length) {
          throw new SuperadminCacheTenantNotFoundException();
        }
        const client = await this.requireRedisClient();
        let keysRemoved = 0;
        try {
          for (const tenantId of tenantIds) {
            keysRemoved += await this.unlinkByPattern(client, buildTenantCachePattern(tenantId));
          }
        } catch {
          throw new SuperadminCacheRedisUnavailableException();
        }
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_CACHE_EVENTS.TENANT_FLUSHED,
            entityId: tenantIds.length === 1 ? tenantIds[0]! : generateUuidV4(),
            gymId: tenantIds.length === 1 ? tenantIds[0]! : null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { tenantCount: tenantIds.length, keysRemoved },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Selected tenant cache cleared successfully.',
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
