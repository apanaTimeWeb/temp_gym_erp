// RESPONSIBILITY: Rule 118 financial SQL aggregates (net revenue, approved expenses, breakdown, 6-month series) (Rules 7, 21, 71, 109, 118).
// FLOW: QueryService -> FinanceRepository -> TENANT_DB (payments, payment_refunds, expenses, tenant_settings).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  MANAGER_REPORTS_LIMITS,
  REPORTS_SETTLED_PAYMENT_STATUSES,
  REPORTS_SETTLED_REFUND_STATUSES,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-constants/manager-reports-overview.constants';
import {
  computePercent,
  shiftMonthPrefix,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-domain/manager-reports-overview.domain';

import type { ReportsFinanceSnapshot } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-types/manager-reports-overview.types';
import type { QueryRunner } from 'typeorm';

function toMap(raw: unknown): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of extractReturningRows<{ ym: string; amt: string | number }>(raw)) map.set(r.ym, toNonNegInt(r.amt));
  return map;
}

/** Concern-split repository computing Rule 118 net settled revenue and APPROVED expenses. */
@Injectable()
export class ManagerReportsOverviewFinanceRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findBusinessTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (runner) => {
      const raw: unknown = await runner.query(
        `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL LIMIT 1`,
        [gymId],
      );
      const tz = extractReturningRows<{ business_timezone?: string }>(raw)[0]?.business_timezone;
      return tz && isValidIanaTimezone(tz) ? tz : 'Asia/Kolkata';
    });
  }

  /** Computes net revenue, approved expenses, 6-month P&L series, and category breakdown. */
  async fetchFinance(
    gymId: string,
    branchId: string,
    timezone: string,
    from: string,
    to: string,
    todayDate: string,
  ): Promise<ReportsFinanceSnapshot> {
    const currentMonth = todayDate.slice(0, 7);
    const earliestMonth = shiftMonthPrefix(todayDate, -(MANAGER_REPORTS_LIMITS.MONTHLY_SERIES_WINDOW - 1));
    const settledPay = [...REPORTS_SETTLED_PAYMENT_STATUSES];
    const settledRef = [...REPORTS_SETTLED_REFUND_STATUSES];

    const [payRaw, refRaw, expRaw, catRaw, paySeriesRaw, refSeriesRaw, expSeriesRaw] = await this.withRunner(
      async (runner) => {
        const payRes: unknown = await runner.query(
          `SELECT COALESCE(SUM(p."amount_minor"), 0)::bigint AS "gross",
                  COALESCE(SUM(p."amount_minor") FILTER (WHERE to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') = $6), 0)::bigint AS "month_gross"
           FROM "payments" p
           WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
             AND p."status"::text = ANY($7::text[])
             AND to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5`,
          [gymId, branchId, timezone, from, to, currentMonth, settledPay],
        );
        const refRes: unknown = await runner.query(
          `SELECT COALESCE(SUM(r."amount_minor"), 0)::bigint AS "ref",
                  COALESCE(SUM(r."amount_minor") FILTER (WHERE to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') = $6), 0)::bigint AS "month_ref"
           FROM "payment_refunds" r
           WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
             AND r."status"::text = ANY($7::text[])
             AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5`,
          [gymId, branchId, timezone, from, to, currentMonth, settledRef],
        );
        const expRes: unknown = await runner.query(
          `SELECT COALESCE(SUM(e."amount_minor"), 0)::bigint AS "amt"
           FROM "expenses" e
           WHERE e."gym_id" = $1::uuid AND e."branch_id" = $2::uuid AND e."deleted_at" IS NULL
             AND e."status" = 'APPROVED' AND e."expense_date" BETWEEN $3::date AND $4::date`,
          [gymId, branchId, from, to],
        );
        const catRes: unknown = await runner.query(
          `SELECT e."category", COALESCE(SUM(e."amount_minor"), 0)::bigint AS "amt"
           FROM "expenses" e
           WHERE e."gym_id" = $1::uuid AND e."branch_id" = $2::uuid AND e."deleted_at" IS NULL
             AND e."status" = 'APPROVED' AND e."expense_date" BETWEEN $3::date AND $4::date
           GROUP BY e."category" ORDER BY "amt" DESC`,
          [gymId, branchId, from, to],
        );
        const paySeriesRes: unknown = await runner.query(
          `SELECT to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym",
                  COALESCE(SUM(p."amount_minor"), 0)::bigint AS "amt"
           FROM "payments" p
           WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
             AND p."status"::text = ANY($4::text[])
             AND to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') >= $5
           GROUP BY "ym"`,
          [gymId, branchId, timezone, settledPay, earliestMonth],
        );
        const refSeriesRes: unknown = await runner.query(
          `SELECT to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym",
                  COALESCE(SUM(r."amount_minor"), 0)::bigint AS "amt"
           FROM "payment_refunds" r
           WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
             AND r."status"::text = ANY($4::text[])
             AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') >= $5
           GROUP BY "ym"`,
          [gymId, branchId, timezone, settledRef, earliestMonth],
        );
        const expSeriesRes: unknown = await runner.query(
          `SELECT to_char(e."expense_date", 'YYYY-MM') AS "ym", COALESCE(SUM(e."amount_minor"), 0)::bigint AS "amt"
           FROM "expenses" e
           WHERE e."gym_id" = $1::uuid AND e."branch_id" = $2::uuid AND e."deleted_at" IS NULL
             AND e."status" = 'APPROVED' AND to_char(e."expense_date", 'YYYY-MM') >= $3
           GROUP BY "ym"`,
          [gymId, branchId, earliestMonth],
        );
        return [payRes, refRes, expRes, catRes, paySeriesRes, refSeriesRes, expSeriesRes] as const;
      },
    );

    const pay = extractReturningRows<Record<string, string | number>>(payRaw)[0] ?? {};
    const ref = extractReturningRows<Record<string, string | number>>(refRaw)[0] ?? {};
    const totalRevenueMinor = Math.max(0, toNonNegInt(pay.gross) - toNonNegInt(ref.ref));
    const monthlyRevenueMinor = Math.max(0, toNonNegInt(pay.month_gross) - toNonNegInt(ref.month_ref));
    const totalExpensesMinor = toNonNegInt(extractReturningRows<{ amt: string | number }>(expRaw)[0]?.amt);

    const pMap = toMap(paySeriesRaw);
    const rMap = toMap(refSeriesRaw);
    const eMap = toMap(expSeriesRaw);
    const revenueData = Array.from({ length: MANAGER_REPORTS_LIMITS.MONTHLY_SERIES_WINDOW }, (_, idx) => {
      const month = shiftMonthPrefix(todayDate, idx - (MANAGER_REPORTS_LIMITS.MONTHLY_SERIES_WINDOW - 1));
      const revenue = Math.max(0, (pMap.get(month) ?? 0) - (rMap.get(month) ?? 0));
      const expenses = eMap.get(month) ?? 0;
      return { month, revenue, expenses, profit: revenue - expenses };
    });

    const expenseBreakdown = extractReturningRows<{ category: string; amt: string | number }>(catRaw).map((row) => {
      const amount = toNonNegInt(row.amt);
      return { category: row.category, amount, percentage: computePercent(amount, totalExpensesMinor) };
    });

    return { todayDate, totalRevenueMinor, monthlyRevenueMinor, totalExpensesMinor, revenueData, expenseBreakdown };
  }
}
