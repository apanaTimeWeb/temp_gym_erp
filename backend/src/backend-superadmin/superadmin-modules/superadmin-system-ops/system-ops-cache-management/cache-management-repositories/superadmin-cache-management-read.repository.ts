// RESPONSIBILITY: Parameterized read-only MASTER_DB queries on platform_gyms for cache-flush tenant selection (Rules 0A.2, 17, 75).
// FLOW: QueryService/Orchestrator -> SuperadminCacheManagementReadRepository -> MASTER_DB.platform_gyms (zero PII).

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { CACHE_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';

import type { CacheTenantWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-types/superadmin-cache-management.types';

/** Read-only repository reading active platform_gyms IDs and names strictly without owner PII. */
@Injectable()
export class SuperadminCacheManagementReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Returns active gyms eligible for scoped Redis cache invalidation (zero email/phone/Aadhaar). */
  async listActiveTenants(): Promise<CacheTenantWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "gym_name" AS "name"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL
       ORDER BY "gym_name" ASC, "id" ASC
       LIMIT $1::int`,
      [CACHE_LIMITS.MAX_TENANTS_LIST],
    );
    return extractReturningRows<CacheTenantWire>(raw);
  }

  /** Returns active subset of requested gym UUIDs to reject missing/soft-deleted IDs before flushing. */
  async findExistingActiveTenantIds(tenantIds: readonly string[]): Promise<string[]> {
    if (tenantIds.length === 0) return [];
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id"
       FROM "platform_gyms"
       WHERE "id" = ANY($1::uuid[]) AND "deleted_at" IS NULL`,
      [tenantIds],
    );
    return extractReturningRows<{ id: string }>(raw).map((row) => row.id);
  }
}
