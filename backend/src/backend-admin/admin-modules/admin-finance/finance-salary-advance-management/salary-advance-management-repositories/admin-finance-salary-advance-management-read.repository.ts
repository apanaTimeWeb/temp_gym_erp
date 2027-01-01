// RESPONSIBILITY: Parameterized read-only TENANT_DB lookup verifying active staff ownership inside caller gym_id (Rules 7, 39B, 70).
// FLOW: Orchestrator -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { AdvanceStaffOwnerRow } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-types/admin-finance-salary-advance-management.types';

/** Read-only staff ownership guard scoped strictly to verified JWT `gym_id`. */
@Injectable()
export class AdminFinanceSalaryAdvanceManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findActiveStaffOwner(gymId: string, staffId: string): Promise<AdvanceStaffOwnerRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `SELECT "id", "primary_branch_id", "full_name" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`;
      return extractReturningRows<AdvanceStaffOwnerRow>(await runner.query(sql, [gymId, staffId]))[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
