// RESPONSIBILITY: Parameterized TENANT_DB read queries for immutable staff ledger entries and staff ownership checks (Rules 7, 39B, 70, 119).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero writes).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { STAFF_LEDGER_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';

import type { RawStaffLedgerRow } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Read repository enforcing gym_id isolation on immutable ledger_entries (Rule 119). */
@Injectable()
export class AdminFinanceStaffLedgerManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (q: (sql: string, p?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, p) => runner.query(sql, p));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Confirms staff belongs to caller `gymId` before serving ledger rows. */
  async existsActiveStaff(gymId: string, staffId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, staffId])).length > 0);
  }

  /** Returns immutable ledger entries chronologically for exact running-balance calculation. */
  async findEntriesByStaff(gymId: string, staffId: string): Promise<RawStaffLedgerRow[]> {
    const sql = `
      SELECT "id", "staff_id", "journal_id", "created_at", "entry_type",
             "direction", "amount_minor", "currency", "reference_type",
             "reference_id", "payment_method", "narration"
      FROM "ledger_entries"
      WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid
      ORDER BY "created_at" ASC, "id" ASC
      LIMIT $3::int`;
    return this.withRunner(async (q) =>
      extractReturningRows<RawStaffLedgerRow>(await q(sql, [gymId, staffId, STAFF_LEDGER_LIMITS.MAX_ENTRIES_READ])),
    );
  }
}
