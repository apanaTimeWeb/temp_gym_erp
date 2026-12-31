// RESPONSIBILITY: Read-only SQL repository computing real per-branch monthly P&L from TENANT_DB payments, payrolls, and APPROVED expenses (Rules 7, 109, 118).
// FLOW: QueryService -> PnlReadRepository -> TENANT_DB (tenant-TZ payment bucketing; statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { PAYOUTS_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';

import type { RawPnlComponentRow } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

/** Concern-split P&L read repository (Rule 7) executing single CTE rollup without N+1 queries. */
@Injectable()
export class AdminFinancePayoutsManagementPnlReadRepository {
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

  /** Aggregates settled payments (tenant TZ), payrolls, and APPROVED expenses grouped by (branch, month, currency). */
  async fetchBranchMonthlyPnl(
    gymId: string,
    branchId?: string,
    month?: string,
  ): Promise<RawPnlComponentRow[]> {
    const params: unknown[] = [gymId, PAYOUTS_LIMITS.DEFAULT_TIMEZONE];
    let branchCondPay = '';
    let branchCondPr = '';
    let branchCondExp = '';
    let monthCond = '';

    if (branchId) {
      params.push(branchId);
      const i = params.length;
      branchCondPay = ` AND p."branch_id" = $${i}::uuid`;
      branchCondPr = ` AND pr."branch_id" = $${i}::uuid`;
      branchCondExp = ` AND e."branch_id" = $${i}::uuid`;
    }
    if (month) {
      params.push(month);
      monthCond = ` AND u."month" = $${params.length}`;
    }

    const sql = `
      WITH tz AS (
        SELECT COALESCE(
          (SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL ORDER BY ts."created_at" ASC LIMIT 1),
          $2::text
        ) AS "zone"
      ),
      rev AS (
        SELECT p."branch_id",
               TO_CHAR(COALESCE(p."paid_at", p."created_at") AT TIME ZONE (SELECT "zone" FROM tz), 'YYYY-MM') AS "month",
               p."currency",
               SUM(p."amount_minor")::bigint AS "revenue_minor",
               SUM(p."gst_amount_minor")::bigint AS "tax_minor"
        FROM "payments" p
        WHERE p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
          AND p."status" IN ('PAID', 'COMPLETED', 'SETTLED')${branchCondPay}
        GROUP BY p."branch_id", "month", p."currency"
      ),
      pay AS (
        SELECT pr."branch_id", pr."period_month" AS "month", pr."currency",
               SUM(pr."total_minor")::bigint AS "staff_cost_minor"
        FROM "payrolls" pr
        WHERE pr."gym_id" = $1::uuid AND pr."deleted_at" IS NULL${branchCondPr}
        GROUP BY pr."branch_id", pr."period_month", pr."currency"
      ),
      exp AS (
        SELECT e."branch_id", TO_CHAR(e."expense_date", 'YYYY-MM') AS "month", e."currency",
               SUM(CASE WHEN UPPER(e."category") IN ('RENT', 'UTILITIES') THEN e."amount_minor" ELSE 0 END)::bigint AS "rent_utilities_minor",
               SUM(CASE WHEN UPPER(e."category") = 'MARKETING' THEN e."amount_minor" ELSE 0 END)::bigint AS "marketing_minor",
               SUM(CASE WHEN UPPER(e."category") NOT IN ('RENT', 'UTILITIES', 'MARKETING') THEN e."amount_minor" ELSE 0 END)::bigint AS "misc_expenses_minor"
        FROM "expenses" e
        WHERE e."gym_id" = $1::uuid AND e."deleted_at" IS NULL AND e."status" = 'APPROVED'
          AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%'${branchCondExp}
        GROUP BY e."branch_id", "month", e."currency"
      ),
      keys AS (
        SELECT "branch_id", "month", "currency" FROM rev
        UNION SELECT "branch_id", "month", "currency" FROM pay
        UNION SELECT "branch_id", "month", "currency" FROM exp
      )
      SELECT u."branch_id", COALESCE(b."name", u."branch_id"::text) AS "branch_name",
             u."month", u."currency",
             COALESCE(rev."revenue_minor", 0)::bigint::text AS "revenue_minor",
             COALESCE(rev."tax_minor", 0)::bigint::text AS "tax_minor",
             COALESCE(pay."staff_cost_minor", 0)::bigint::text AS "staff_cost_minor",
             COALESCE(exp."rent_utilities_minor", 0)::bigint::text AS "rent_utilities_minor",
             COALESCE(exp."marketing_minor", 0)::bigint::text AS "marketing_minor",
             COALESCE(exp."misc_expenses_minor", 0)::bigint::text AS "misc_expenses_minor"
      FROM keys u
      LEFT JOIN "branches" b ON b."id" = u."branch_id" AND b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
      LEFT JOIN rev ON rev."branch_id" = u."branch_id" AND rev."month" = u."month" AND rev."currency" = u."currency"
      LEFT JOIN pay ON pay."branch_id" = u."branch_id" AND pay."month" = u."month" AND pay."currency" = u."currency"
      LEFT JOIN exp ON exp."branch_id" = u."branch_id" AND exp."month" = u."month" AND exp."currency" = u."currency"
      WHERE 1 = 1${monthCond}`;

    return this.withRunner(async (q) => extractReturningRows<RawPnlComponentRow>(await q(sql, params)));
  }
}
