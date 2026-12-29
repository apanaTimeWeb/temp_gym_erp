// RESPONSIBILITY: Rule 118 settled net-revenue SQL aggregates deducting processed/disbursed refunds consistently (Rules 7, 21, 71, 109, 118).
// FLOW: QueryService -> FinanceRepo -> TenantDataSourceManager -> TENANT_DB (integer minor units only).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  DASHBOARD_OVERVIEW_LIMITS,
  DASHBOARD_SETTLED_PAYMENT_STATUSES,
  DASHBOARD_SETTLED_REFUND_STATUSES,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';
import {
  shiftMonthPrefix,
  toNonNegativeInt,
  toSafeInt,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';

import type {
  OverviewFinanceSnapshot,
  ResolvedDateWindow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

/** Concern-split repository computing Rule 118 net settled revenue and pending dues. */
@Injectable()
export class ManagerDashboardOverviewFinanceRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(
    work: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>,
  ): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Computes settled gross payments minus processed/disbursed refunds across totals, today, and monthly series. */
  async fetchFinance(
    gymId: string,
    branchId: string,
    win: ResolvedDateWindow,
  ): Promise<OverviewFinanceSnapshot> {
    const earliestMonth = shiftMonthPrefix(win.todayDate, -(DASHBOARD_OVERVIEW_LIMITS.CHART_MONTHS_WINDOW - 1));

    const [payRes, refRes, dueRes, paySeriesRes, refSeriesRes] = await this.withRunner(async (query) => {
      const pRes = await query(
        `SELECT
           COALESCE(SUM(p."amount_minor"), 0)::bigint AS "total_gross",
           COALESCE(SUM(p."amount_minor") FILTER (WHERE to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') = $4), 0)::bigint AS "month_gross",
           COALESCE(SUM(p."amount_minor") FILTER (WHERE to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') = $5), 0)::bigint AS "prev_month_gross",
           COALESCE(SUM(p."amount_minor") FILTER (WHERE to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') = $6), 0)::bigint AS "today_gross"
         FROM "payments" p
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
           AND p."status"::text = ANY($7::text[])`,
        [gymId, branchId, win.timezone, win.monthPrefix, win.prevMonthPrefix, win.todayDate, [...DASHBOARD_SETTLED_PAYMENT_STATUSES]],
      );
      const rRes = await query(
        `SELECT
           COALESCE(SUM(r."amount_minor"), 0)::bigint AS "total_ref",
           COALESCE(SUM(r."amount_minor") FILTER (WHERE to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') = $4), 0)::bigint AS "month_ref",
           COALESCE(SUM(r."amount_minor") FILTER (WHERE to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') = $5), 0)::bigint AS "prev_month_ref",
           COALESCE(SUM(r."amount_minor") FILTER (WHERE to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') = $6), 0)::bigint AS "today_ref"
         FROM "payment_refunds" r
         WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
           AND r."status"::text = ANY($7::text[])`,
        [gymId, branchId, win.timezone, win.monthPrefix, win.prevMonthPrefix, win.todayDate, [...DASHBOARD_SETTLED_REFUND_STATUSES]],
      );
      const dRes = await query(
        `SELECT COALESCE(SUM(GREATEST(0, m."cached_due_minor")), 0)::bigint AS "pending_minor"
         FROM "members" m
         WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const psRes = await query(
        `SELECT to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym",
                COALESCE(SUM(p."amount_minor"), 0)::bigint AS "gross"
         FROM "payments" p
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
           AND p."status"::text = ANY($4::text[])
           AND to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') >= $5
         GROUP BY "ym"`,
        [gymId, branchId, win.timezone, [...DASHBOARD_SETTLED_PAYMENT_STATUSES], earliestMonth],
      );
      const rsRes = await query(
        `SELECT to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym",
                COALESCE(SUM(r."amount_minor"), 0)::bigint AS "refund"
         FROM "payment_refunds" r
         WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
           AND r."status"::text = ANY($4::text[])
           AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') >= $5
         GROUP BY "ym"`,
        [gymId, branchId, win.timezone, [...DASHBOARD_SETTLED_REFUND_STATUSES], earliestMonth],
      );
      return [pRes, rRes, dRes, psRes, rsRes] as const;
    });

    const pay = (payRes as Array<Record<string, unknown>>)[0] ?? {};
    const ref = (refRes as Array<Record<string, unknown>>)[0] ?? {};
    const due = (dueRes as Array<Record<string, unknown>>)[0] ?? {};

    const grossMap = new Map<string, number>();
    for (const row of paySeriesRes as Array<{ ym: string; gross: number | string }>) {
      grossMap.set(row.ym, toSafeInt(row.gross));
    }
    const refMap = new Map<string, number>();
    for (const row of refSeriesRes as Array<{ ym: string; refund: number | string }>) {
      refMap.set(row.ym, toSafeInt(row.refund));
    }

    const revenueChart = Array.from({ length: DASHBOARD_OVERVIEW_LIMITS.CHART_MONTHS_WINDOW }, (_, idx) => {
      const ym = shiftMonthPrefix(win.todayDate, idx - (DASHBOARD_OVERVIEW_LIMITS.CHART_MONTHS_WINDOW - 1));
      return { month: ym, revenue: (grossMap.get(ym) ?? 0) - (refMap.get(ym) ?? 0) };
    });

    return {
      totalRevenueMinor: toSafeInt(pay.total_gross as number | string) - toSafeInt(ref.total_ref as number | string),
      monthlyRevenueMinor: toSafeInt(pay.month_gross as number | string) - toSafeInt(ref.month_ref as number | string),
      prevMonthRevenueMinor: toSafeInt(pay.prev_month_gross as number | string) - toSafeInt(ref.prev_month_ref as number | string),
      todayCollectionMinor: toSafeInt(pay.today_gross as number | string) - toSafeInt(ref.today_ref as number | string),
      pendingPaymentsMinor: toNonNegativeInt(due.pending_minor as number | string),
      revenueChart,
    };
  }
}
