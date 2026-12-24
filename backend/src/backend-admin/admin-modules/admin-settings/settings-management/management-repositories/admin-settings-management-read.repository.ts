// RESPONSIBILITY: Parameterized TENANT_DB read queries for tenant_settings and read-only role overrides (Rules 0G, 7, 39, 70).
// FLOW: QueryService -> AdminSettingsManagementReadRepository -> TenantDataSourceManagerService -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawTenantRoleOverrideRow,
  RawTenantSettingRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository scoped strictly to the verified `gymId` inside TENANT_DB. */
@Injectable()
export class AdminSettingsManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Loads all active settings rows for a single tenant gym (never unscoped). */
  async findAllActiveByGym(
    gymId: string,
    manager?: EntityManager,
  ): Promise<RawTenantSettingRow[]> {
    const query = `
      SELECT
        "id",
        "gym_id",
        "branch_id",
        "setting_key",
        "setting_value_json",
        "business_timezone",
        "created_at",
        "updated_at"
      FROM "tenant_settings"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
      ORDER BY "setting_key" ASC
    `;
    if (manager) {
      const rows: unknown = await manager.query(query, [gymId]);
      return extractReturningRows<RawTenantSettingRow>(rows);
    }
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(query, [gymId]);
      return extractReturningRows<RawTenantSettingRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant-scoped role permission overrides (sibling table; strictly read-only). */
  async findActiveRoleOverridesByGym(gymId: string): Promise<RawTenantRoleOverrideRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(
        `SELECT "role_code", "permission_key", "is_allowed"
         FROM "tenant_role_permission_overrides"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
         ORDER BY "role_code" ASC, "permission_key" ASC`,
        [gymId],
      );
      return extractReturningRows<RawTenantRoleOverrideRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
