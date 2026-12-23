// RESPONSIBILITY: Read service returning truthful Redis telemetry and active tenant selector rows (Rules 75, 113).
// FLOW: QueryController -> SuperadminCacheManagementQueryService -> RedisClientService / ReadRepository.

import { Injectable } from '@nestjs/common';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import {
  buildConnectedTelemetry,
  buildDisconnectedTelemetry,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-domain/superadmin-cache-management.domain';
import { SuperadminCacheManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-repositories/superadmin-cache-management-read.repository';

import type {
  CacheTenantWire,
  RedisTelemetryWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-types/superadmin-cache-management.types';

/** CQRS read service reporting DISCONNECTED honestly whenever Redis is disabled or unreachable. */
@Injectable()
export class SuperadminCacheManagementQueryService {
  constructor(
    private readonly redisClient: RedisClientService,
    private readonly readRepo: SuperadminCacheManagementReadRepository,
  ) {}

  /** Queries live Redis INFO + DBSIZE; returns DISCONNECTED zeros when Redis is unavailable. */
  async getRedisTelemetry(): Promise<RedisTelemetryWire> {
    try {
      const client = await this.redisClient.getClient();
      if (!client) return buildDisconnectedTelemetry();
      const [infoMemory, infoStats, infoServer, totalKeys] = await Promise.all([
        client.info('memory'),
        client.info('stats'),
        client.info('server'),
        client.dbsize(),
      ]);
      const combinedInfo = `${infoMemory}\n${infoStats}\n${infoServer}`;
      return buildConnectedTelemetry(combinedInfo, totalKeys);
    } catch {
      return buildDisconnectedTelemetry();
    }
  }

  /** Returns active tenant gyms eligible for scoped cache flush (zero owner PII). */
  async listTenants(): Promise<CacheTenantWire[]> {
    return this.readRepo.listActiveTenants();
  }
}
