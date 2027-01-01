// RESPONSIBILITY: Parameterized read-only TENANT_DB branch ownership lookup for data-export-requests (Rules 7, 39B, 70).
// FLOW: Orchestrator -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { DataExportBranchView } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-types/admin-data-export-requests.types';

/** Read-only branch ownership guard and branch selector lookup scoped strictly to verified JWT `gym_id`. */
@Injectable()
export class AdminDataExportRequestsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async existsActiveBranch(gymId: string, branchId: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`;
      return extractReturningRows<{ ok: number }>(await runner.query(sql, [gymId, branchId])).length > 0;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async listActiveBranches(gymId: string): Promise<DataExportBranchView[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT "id", "name", COALESCE("is_primary", false) AS "is_primary"
        FROM "branches"
        WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
        ORDER BY "is_primary" DESC, "name" ASC
      `;
      const rows = extractReturningRows<{ id: string; name: string; is_primary: boolean }>(
        await runner.query(sql, [gymId]),
      );
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        isPrimary: Boolean(row.is_primary),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
