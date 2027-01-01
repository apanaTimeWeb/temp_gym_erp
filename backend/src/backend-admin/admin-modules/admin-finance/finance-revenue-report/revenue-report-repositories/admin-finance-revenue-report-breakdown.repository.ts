// RESPONSIBILITY: Concern-split read-only TENANT_DB repository for per-method, per-plan, and monthly revenue breakdowns (Rules 7, 118).
// FLOW: QueryService -> BreakdownRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  MonthlyRevenueRawRow,
  RevenueByMethodRawRow,
  RevenueByPlanRawRow,
  RevenueDateWindow,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';

/** Read-only repository keeping payment methods separate (never lumping non-cash) per Rule 118. */
@Injectable()
export class AdminFinanceRevenueReportBreakdownRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async fetchRevenueByMethod(gymId: string, w: RevenueDateWindow, branchId?: string): Promise<RevenueByMethodRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<Record<string, string | number>>(await runner.query(
        `SELECT
           p."method"::text AS "method",
           COALESCE(SUM(p."amount_minor"), 0)::text AS "amount_minor",
           COUNT(*)::int AS "count"
         FROM "payments" p
         WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
           AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
           AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
         GROUP BY p."method"
         ORDER BY SUM(p."amount_minor") DESC, p."method" ASC`,
        [gymId, branchId ?? null, w.from, w.to, w.timezone],
      ));
      return rows.map((r) => ({ method: String(r['method'] ?? ''), amountMinor: String(r['amount_minor'] ?? '0'), count: Number(r['count'] ?? 0) }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchRevenueByPlan(gymId: string, w: RevenueDateWindow, branchId?: string): Promise<RevenueByPlanRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<Record<string, string | number>>(await runner.query(
        `SELECT
           mp."name" AS "plan_name",
           COALESCE(SUM(ms."paid_minor"), 0)::text AS "amount_minor",
           COUNT(*)::int AS "count"
         FROM "member_subscriptions" ms
         INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid
         WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
           AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
           AND ms."start_date" BETWEEN $3::date AND $4::date
         GROUP BY mp."name"
         ORDER BY SUM(ms."paid_minor") DESC, mp."name" ASC`,
        [gymId, branchId ?? null, w.from, w.to],
      ));
      return rows.map((r) => ({ planName: String(r['plan_name'] ?? ''), amountMinor: String(r['amount_minor'] ?? '0'), count: Number(r['count'] ?? 0) }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchMonthlyRevenue(gymId: string, w: RevenueDateWindow, branchId?: string): Promise<MonthlyRevenueRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<Record<string, string>>(await runner.query(
        `WITH months AS (
           SELECT generate_series(date_trunc('month', $3::date), date_trunc('month', $4::date), interval '1 month')::date AS "month_start"
         )
         SELECT
           to_char(m."month_start", 'YYYY-MM') AS "month",
           (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
             WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
               AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
               AND date_trunc('month', (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date) = m."month_start") AS "gross_revenue_minor",
           (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
             WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
               AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
               AND date_trunc('month', (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date) = m."month_start") AS "refunds_minor",
           (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
             WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
               AND e."status" = 'APPROVED'::"expenses_status_enum"
               AND date_trunc('month', e."expense_date") = m."month_start"
               AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%') AS "approved_expenses_minor",
           (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
             WHERE pr."gym_id" = $1::uuid AND ($2::uuid IS NULL OR pr."branch_id" = $2::uuid) AND pr."deleted_at" IS NULL
               AND pr."period_month" = to_char(m."month_start", 'YYYY-MM')) AS "paid_payroll_minor"
         FROM months m
         ORDER BY m."month_start" ASC`,
        [gymId, branchId ?? null, w.from, w.to, w.timezone],
      ));
      return rows.map((r) => ({
        month: String(r['month'] ?? ''),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
        approvedExpensesMinor: String(r['approved_expenses_minor'] ?? '0'),
        paidPayrollMinor: String(r['paid_payroll_minor'] ?? '0'),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
