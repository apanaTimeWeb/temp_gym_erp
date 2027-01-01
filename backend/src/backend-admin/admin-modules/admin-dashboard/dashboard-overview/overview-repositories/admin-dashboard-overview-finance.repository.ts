// RESPONSIBILITY: Rule 118 P&L-parity read-only TENANT_DB repository (settled payments minus finalized refunds minus APPROVED-only expenses).
// FLOW: QueryService -> FinanceRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { DASHBOARD_LIMITS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';

import type {
  DashboardBranchPerfRow,
  DashboardFinanceTotalsRow,
  DashboardMonthlyTrendRow,
  ResolvedDashboardWindow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

/** Financial aggregation repository strictly enforcing Rule 118 cross-role P&L parity. */
@Injectable()
export class AdminDashboardOverviewFinanceRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async fetchFinanceTotals(
    gymId: string,
    window: ResolvedDashboardWindow,
    branchId?: string,
  ): Promise<DashboardFinanceTotalsRow> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const currencyRows = extractReturningRows<{ currency: string; revenue_minor: string; transaction_count: number }>(
        await runner.query(
          `SELECT p."currency",
                  COALESCE(SUM(p."amount_minor"), 0)::text AS "revenue_minor",
                  COUNT(*)::int AS "transaction_count"
           FROM "payments" p
           WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
             AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
             AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
           GROUP BY p."currency"
           ORDER BY SUM(p."amount_minor") DESC, p."currency" ASC`,
          [gymId, branchId ?? null, window.startDate, window.endDate, window.timezone],
        ),
      );
      const activeCurrency = currencyRows[0]?.currency?.trim() || DASHBOARD_LIMITS.DEFAULT_CURRENCY;
      const sql = `
        SELECT
          $6::text AS "currency",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND p."currency" = $6
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")) AS "gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
              AND r."currency" = $6
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")) AS "refunds_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
              AND e."currency" = $6
              AND e."status" = 'APPROVED'::"expenses_status_enum") AS "expenses_minor",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND p."currency" = $6
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date) AS "period_gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
              AND r."currency" = $6
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date) AS "period_refunds_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
              AND e."currency" = $6
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND e."expense_date" BETWEEN $3::date AND $4::date) AS "period_expenses_minor",
          (SELECT COALESCE(SUM(ms."due_minor"), 0)::text FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
              AND ms."currency" = $6
              AND ms."status" IN ('PENDING'::"member_subs_status_enum", 'ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum")) AS "pending_payments_minor",
          (
            EXISTS (SELECT 1 FROM "payment_refunds" r
              WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
                AND r."currency" <> $6 AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date)
            OR EXISTS (SELECT 1 FROM "expenses" e
              WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
                AND e."currency" <> $6 AND e."status" = 'APPROVED'::"expenses_status_enum"
                AND e."expense_date" BETWEEN $3::date AND $4::date)
            OR EXISTS (SELECT 1 FROM "member_subscriptions" ms
              WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
                AND ms."currency" <> $6
                AND ms."status" IN ('PENDING'::"member_subs_status_enum", 'ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum"))
          ) AS "has_other_period_currency"
      `;
      const row = extractReturningRows<Record<string, string>>(
        await runner.query(sql, [
          gymId,
          branchId ?? null,
          window.startDate,
          window.endDate,
          window.timezone,
          activeCurrency,
        ]),
      )[0] ?? {};
      return {
        currency: activeCurrency,
        hasMixedCurrencies: currencyRows.length > 1 || Boolean(row['has_other_period_currency']),
        currencyTotals: currencyRows.map((c) => ({
          currency: String(c.currency),
          revenueMinor: String(c.revenue_minor ?? '0'),
          transactionCount: Number(c.transaction_count ?? 0),
        })),
        grossRevenueMinor: row['gross_revenue_minor'] ?? '0',
        refundsMinor: row['refunds_minor'] ?? '0',
        expensesMinor: row['expenses_minor'] ?? '0',
        periodGrossRevenueMinor: row['period_gross_revenue_minor'] ?? '0',
        periodRefundsMinor: row['period_refunds_minor'] ?? '0',
        periodExpensesMinor: row['period_expenses_minor'] ?? '0',
        pendingPaymentsMinor: row['pending_payments_minor'] ?? '0',
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchMonthlyTrends(
    gymId: string,
    window: ResolvedDashboardWindow,
    branchId?: string,
    currency?: string,
  ): Promise<DashboardMonthlyTrendRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        WITH months AS (
          SELECT generate_series(
            date_trunc('month', $3::date) - (($5::int - 1) || ' months')::interval,
            date_trunc('month', $3::date),
            interval '1 month'
          )::date AS "month_start"
        )
        SELECT
          to_char(m."month_start", 'YYYY-MM') AS "month",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND ($6::text IS NULL OR p."currency" = $6)
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND date_trunc('month', (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $4)::date) = m."month_start") AS "gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
              AND ($6::text IS NULL OR r."currency" = $6)
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND date_trunc('month', (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $4)::date) = m."month_start") AS "refunds_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
              AND ($6::text IS NULL OR e."currency" = $6)
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND date_trunc('month', e."expense_date") = m."month_start") AS "expenses_minor",
          (SELECT COUNT(*)::int FROM "members" mem
            WHERE mem."gym_id" = $1::uuid AND ($2::uuid IS NULL OR mem."branch_id" = $2::uuid) AND mem."deleted_at" IS NULL
              AND (mem."created_at" AT TIME ZONE $4)::date < (m."month_start" + interval '1 month')::date) AS "member_count"
        FROM months m
        ORDER BY m."month_start" ASC
      `;
      const rows = extractReturningRows<Record<string, string | number>>(
        await runner.query(sql, [gymId, branchId ?? null, window.endDate, window.timezone, window.trendMonths, currency ?? null]),
      );
      return rows.map((r) => ({
        month: String(r['month'] ?? ''),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
        expensesMinor: String(r['expenses_minor'] ?? '0'),
        memberCount: Number(r['member_count'] ?? 0),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchBranchLeaderboard(
    gymId: string,
    window: ResolvedDashboardWindow,
    branchId?: string,
    currency?: string,
  ): Promise<DashboardBranchPerfRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        WITH leaderboard AS (
          SELECT
            b."id",
            b."name",
            (
              COALESCE((SELECT SUM(p."amount_minor") FROM "payments" p
                WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
                  AND ($9::text IS NULL OR p."currency" = $9)
                  AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
                  AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date), 0)
              - COALESCE((SELECT SUM(r."amount_minor") FROM "payment_refunds" r
                WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
                  AND ($9::text IS NULL OR r."currency" = $9)
                  AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                  AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date), 0)
            )::bigint AS "current_net_minor",
            (
              COALESCE((SELECT SUM(p."amount_minor") FROM "payments" p
                WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
                  AND ($9::text IS NULL OR p."currency" = $9)
                  AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
                  AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $7)::date BETWEEN $5::date AND $6::date), 0)
              - COALESCE((SELECT SUM(r."amount_minor") FROM "payment_refunds" r
                WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
                  AND ($9::text IS NULL OR r."currency" = $9)
                  AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                  AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $5::date AND $6::date), 0)
            )::bigint AS "previous_net_minor",
            (SELECT COUNT(*)::int FROM "members" m
              WHERE m."gym_id" = $1::uuid AND m."branch_id" = b."id" AND m."deleted_at" IS NULL
                AND m."status" = 'ACTIVE'::"members_status_enum") AS "active_members"
          FROM "branches" b
          WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL
        )
        SELECT
          "id",
          "name",
          "current_net_minor"::text AS "current_net_minor",
          "previous_net_minor"::text AS "previous_net_minor",
          "active_members"
        FROM leaderboard
        ORDER BY "current_net_minor" DESC, "name" ASC
        LIMIT $8::int
      `;
      const rows = extractReturningRows<Record<string, string | number>>(
        await runner.query(sql, [
          gymId,
          branchId ?? null,
          window.startDate,
          window.endDate,
          window.prevStartDate,
          window.prevEndDate,
          window.timezone,
          DASHBOARD_LIMITS.DEFAULT_LIST_LIMIT,
          currency ?? null,
        ]),
      );
      return rows.map((r) => ({
        id: String(r['id'] ?? ''),
        name: String(r['name'] ?? ''),
        currentNetMinor: String(r['current_net_minor'] ?? '0'),
        previousNetMinor: String(r['previous_net_minor'] ?? '0'),
        activeMembers: Number(r['active_members'] ?? 0),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
