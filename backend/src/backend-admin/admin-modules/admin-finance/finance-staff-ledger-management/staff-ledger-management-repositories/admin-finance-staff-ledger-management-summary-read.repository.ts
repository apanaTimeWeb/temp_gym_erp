// RESPONSIBILITY: Parameterized TENANT_DB read queries for HR/finance summary KPIs with mixed-currency safety (Rules 7, 39B, 70, 109, 118).
// FLOW: QueryService -> SummaryReadRepository -> TENANT_DB (reads staff, payrolls, staff_dues, ledger_entries, tenant_settings).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { STAFF_LEDGER_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';

import type { RawStaffLedgerSummaryRow } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Concern-split read repository for tenant-scoped staff financial summary aggregates (Rule 7). */
@Injectable()
export class AdminFinanceStaffLedgerManagementSummaryReadRepository {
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

  async getTenantTimezone(gymId: string): Promise<string> {
    const sql = `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ business_timezone: string }>(await q(sql, [gymId]))[0]?.business_timezone || STAFF_LEDGER_LIMITS.DEFAULT_TIMEZONE);
  }

  async existsActiveBranch(gymId: string, branchId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, branchId])).length > 0);
  }

  /** Aggregates real staff, payrolls (current TZ month), open staff_dues, and ADVANCE_GIVEN ledger rows per primary currency. */
  async getSummary(gymId: string, branchId: string | undefined, periodMonth: string): Promise<RawStaffLedgerSummaryRow> {
    const params: unknown[] = [gymId, periodMonth];
    const staffBr = branchId ? (() => { params.push(branchId); return ` AND "primary_branch_id" = $${params.length}::uuid`; })() : '';
    const brCol = branchId ? ` AND "branch_id" = $${params.length}::uuid` : '';

    const sql = `
      WITH cur_union AS (
        SELECT "currency" FROM "payrolls" WHERE "gym_id" = $1::uuid AND "period_month" = $2 AND "deleted_at" IS NULL${brCol}
        UNION ALL
        SELECT "currency" FROM "staff_dues" WHERE "gym_id" = $1::uuid AND "status" IN ('OPEN', 'PARTIAL') AND "deleted_at" IS NULL${brCol}
        UNION ALL
        SELECT "currency" FROM "ledger_entries" WHERE "gym_id" = $1::uuid AND "entry_type" = 'ADVANCE_GIVEN' AND "direction" = 'DEBIT'${brCol}
      ),
      cur_meta AS (
        SELECT MIN("currency") AS "primary_currency", COUNT(DISTINCT "currency")::int AS "distinct_currencies" FROM cur_union
      ),
      s_stats AS (
        SELECT COUNT(*)::int AS "total_staff",
               COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS "active_staff"
        FROM "staff" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL${staffBr}
      ),
      p_stats AS (
        SELECT COALESCE(SUM(p."total_minor"::bigint), 0)::bigint AS "payroll_total_minor",
               COALESCE(SUM(p."paid_minor"::bigint), 0)::bigint AS "payroll_paid_minor",
               COALESCE(SUM(p."pending_minor"::bigint), 0)::bigint AS "payroll_pending_minor",
               COUNT(*) FILTER (WHERE p."pending_minor" = 0)::int AS "paid_count",
               COUNT(*) FILTER (WHERE p."pending_minor" > 0)::int AS "pending_payroll_count"
        FROM "payrolls" p CROSS JOIN cur_meta cm
        WHERE p."gym_id" = $1::uuid AND p."period_month" = $2 AND p."deleted_at" IS NULL
          AND (cm."primary_currency" IS NULL OR p."currency" = cm."primary_currency")${branchId ? ` AND p."branch_id" = $${params.length}::uuid` : ''}
      ),
      d_stats AS (
        SELECT COALESCE(SUM(GREATEST(0, d."due_minor" - d."settled_minor")::bigint), 0)::bigint AS "open_dues_minor",
               COUNT(*)::int AS "open_dues_count"
        FROM "staff_dues" d CROSS JOIN cur_meta cm
        WHERE d."gym_id" = $1::uuid AND d."status" IN ('OPEN', 'PARTIAL') AND d."deleted_at" IS NULL
          AND (cm."primary_currency" IS NULL OR d."currency" = cm."primary_currency")${branchId ? ` AND d."branch_id" = $${params.length}::uuid` : ''}
      ),
      l_stats AS (
        SELECT COALESCE(SUM(le."amount_minor"::bigint), 0)::bigint AS "advance_given_minor"
        FROM "ledger_entries" le CROSS JOIN cur_meta cm
        WHERE le."gym_id" = $1::uuid AND le."entry_type" = 'ADVANCE_GIVEN' AND le."direction" = 'DEBIT'
          AND (cm."primary_currency" IS NULL OR le."currency" = cm."primary_currency")${branchId ? ` AND le."branch_id" = $${params.length}::uuid` : ''}
      )
      SELECT ss."total_staff", ss."active_staff",
             ps."payroll_total_minor", ps."payroll_paid_minor", ps."payroll_pending_minor",
             ps."paid_count", ps."pending_payroll_count",
             ds."open_dues_minor", ds."open_dues_count", ls."advance_given_minor",
             COALESCE(cm."distinct_currencies", 0)::int AS "distinct_currencies",
             COALESCE(cm."primary_currency", 'INR') AS "primary_currency"
      FROM s_stats ss CROSS JOIN p_stats ps CROSS JOIN d_stats ds CROSS JOIN l_stats ls CROSS JOIN cur_meta cm`;

    return this.withRunner(async (q) => extractReturningRows<RawStaffLedgerSummaryRow>(await q(sql, params))[0] ?? {
      total_staff: 0, active_staff: 0, payroll_total_minor: 0, payroll_paid_minor: 0,
      payroll_pending_minor: 0, paid_count: 0, pending_payroll_count: 0,
      open_dues_minor: 0, open_dues_count: 0, advance_given_minor: 0,
      distinct_currencies: 0, primary_currency: 'INR',
    });
  }
}
