// RESPONSIBILITY: Read-only SQL aggregates for sales monthly overview and per-plan membership report (Rules 7, 21, 63, 71, 109, 118).
// FLOW: QueryService -> AnalyticsRepository -> single bounded QueryRunner -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  MANAGER_SALES_OVERVIEW_LIMITS,
  SALES_SETTLED_PAYMENT_STATUSES,
  SALES_SETTLED_REFUND_STATUSES,
  SALES_SETTLED_STORE_ORDER_STATUS,
  SALES_UNASSIGNED_PLAN_LABEL,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';
import {
  buildMonthSeries,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-domain/manager-sales-overview.domain';

import type {
  SalesMembershipReportItemWire,
  SalesMembershipReportWireData,
  SalesOverviewWireData,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';
import type { QueryRunner } from 'typeorm';

function toMonthMap(raw: unknown): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of extractReturningRows<{ ym: string; amt: string | number }>(raw)) map.set(row.ym, toNonNegInt(row.amt));
  return map;
}

/** Concern-split repository executing parameterized Rule 118 sales analytics queries on one bounded runner. */
@Injectable()
export class ManagerSalesOverviewAnalyticsRepository {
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

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback. */
  async findBusinessTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (runner) => {
      const raw: unknown = await runner.query(
        `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL LIMIT 1`,
        [gymId],
      );
      const tz = extractReturningRows<{ business_timezone?: string }>(raw)[0]?.business_timezone;
      return tz && isValidIanaTimezone(tz) ? tz : MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_TIMEZONE;
    });
  }

  /** Computes monthly settled net revenue, PAID storeRevenue, and newMembers strictly in caller scope and primary currency. */
  async fetchMonthlyOverview(gymId: string, branchId: string, timezone: string, from: string, to: string): Promise<SalesOverviewWireData> {
    const payStatuses = [...SALES_SETTLED_PAYMENT_STATUSES];
    const refStatuses = [...SALES_SETTLED_REFUND_STATUSES];
    const [currencyRowsRaw, payRaw, refRaw, storeRaw, memRaw] = await this.withRunner(async (runner) => {
      const currencies: unknown = await runner.query(
        `SELECT src."currency", COALESCE(SUM(src."amt"), 0)::text AS "revenue_minor", SUM(src."cnt")::int AS "transaction_count"
         FROM (
           SELECT p."currency", p."amount_minor"::bigint AS "amt", 1::int AS "cnt"
           FROM "payments" p WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
             AND p."status"::text = ANY($6::text[]) AND to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5
           UNION ALL
           SELECT r."currency", (0 - r."amount_minor")::bigint AS "amt", 1::int AS "cnt"
           FROM "payment_refunds" r WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
             AND r."status"::text = ANY($7::text[]) AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5
           UNION ALL
           SELECT o."currency", o."total_minor"::bigint AS "amt", 1::int AS "cnt"
           FROM "store_orders" o WHERE o."gym_id" = $1::uuid AND o."branch_id" = $2::uuid AND o."deleted_at" IS NULL
             AND o."status"::text = $8 AND to_char(o."created_at" AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5
         ) src
         GROUP BY src."currency" ORDER BY SUM(src."amt") DESC, src."currency" ASC`,
        [gymId, branchId, timezone, from, to, payStatuses, refStatuses, SALES_SETTLED_STORE_ORDER_STATUS],
      );
      const parsedCurrencies = extractReturningRows<{ currency: string; revenue_minor: string; transaction_count: number }>(currencies);
      const activeCurrency = parsedCurrencies[0]?.currency?.trim() || MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_CURRENCY;
      const pay: unknown = await runner.query(
        `SELECT to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym", COALESCE(SUM(p."amount_minor"), 0)::bigint AS "amt"
         FROM "payments" p WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
           AND p."currency" = $7
           AND p."status"::text = ANY($6::text[]) AND to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5 GROUP BY "ym"`,
        [gymId, branchId, timezone, from, to, payStatuses, activeCurrency],
      );
      const ref: unknown = await runner.query(
        `SELECT to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM') AS "ym", COALESCE(SUM(r."amount_minor"), 0)::bigint AS "amt"
         FROM "payment_refunds" r WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
           AND r."currency" = $7
           AND r."status"::text = ANY($6::text[]) AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5 GROUP BY "ym"`,
        [gymId, branchId, timezone, from, to, refStatuses, activeCurrency],
      );
      const store: unknown = await runner.query(
        `SELECT to_char(o."created_at" AT TIME ZONE $3, 'YYYY-MM') AS "ym", COALESCE(SUM(o."total_minor"), 0)::bigint AS "amt"
         FROM "store_orders" o WHERE o."gym_id" = $1::uuid AND o."branch_id" = $2::uuid AND o."deleted_at" IS NULL
           AND o."currency" = $7
           AND o."status"::text = $6 AND to_char(o."created_at" AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5 GROUP BY "ym"`,
        [gymId, branchId, timezone, from, to, SALES_SETTLED_STORE_ORDER_STATUS, activeCurrency],
      );
      const mem: unknown = await runner.query(
        `SELECT to_char(COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $3)::date), 'YYYY-MM') AS "ym", COUNT(*)::int AS "amt"
         FROM "members" m WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
           AND COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $3)::date) BETWEEN $4::date AND $5::date GROUP BY "ym"`,
        [gymId, branchId, timezone, from, to],
      );
      return [{ parsedCurrencies, activeCurrency }, pay, ref, store, mem] as const;
    });

    const payMap = toMonthMap(payRaw);
    const refMap = toMonthMap(refRaw);
    const storeMap = toMonthMap(storeRaw);
    const memMap = toMonthMap(memRaw);
    const monthlyRevenue = buildMonthSeries(from, to).map((month) => ({
      month,
      revenue: Math.max(0, (payMap.get(month) ?? 0) - (refMap.get(month) ?? 0)),
      storeRevenue: storeMap.get(month) ?? 0,
      newMembers: memMap.get(month) ?? 0,
    }));
    return {
      monthlyRevenue,
      currency: currencyRowsRaw.activeCurrency,
      hasMixedCurrencies: currencyRowsRaw.parsedCurrencies.length > 1,
      currencyTotals: currencyRowsRaw.parsedCurrencies.map((c) => ({
        currency: String(c.currency),
        revenueMinor: String(c.revenue_minor ?? '0'),
        transactionCount: Number(c.transaction_count ?? 0),
      })),
    };
  }

  /** Computes per-plan receivables, received, remaining, and refunds in primary currency with full-range totals and pagination. */
  async fetchMembershipReport(
    gymId: string, branchId: string, timezone: string, from: string, to: string,
    search: string, page: number, limit: number,
  ): Promise<SalesMembershipReportWireData> {
    const refStatuses = [...SALES_SETTLED_REFUND_STATUSES];
    const [currencyMeta, subRaw, refByPlanRaw, totalRefRaw] = await this.withRunner(async (runner) => {
      const curRaw: unknown = await runner.query(
        `SELECT ms."currency", COALESCE(SUM(ms."total_minor"), 0)::text AS "revenue_minor", COUNT(*)::int AS "transaction_count"
         FROM "member_subscriptions" ms
         WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
           AND ms."start_date" BETWEEN $3::date AND $4::date
         GROUP BY ms."currency" ORDER BY SUM(ms."total_minor") DESC, ms."currency" ASC`,
        [gymId, branchId, from, to],
      );
      const parsedCurrencies = extractReturningRows<{ currency: string; revenue_minor: string; transaction_count: number }>(curRaw);
      const activeCurrency = parsedCurrencies[0]?.currency?.trim() || MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_CURRENCY;
      const sub: unknown = await runner.query(
        `SELECT ms."plan_id", COALESCE(mp."name", $5) AS "plan_name",
                COUNT(DISTINCT ms."member_id")::int AS "total_members",
                COUNT(DISTINCT ms."member_id") FILTER (WHERE ms."status" = 'ACTIVE')::int AS "active_members",
                COALESCE(SUM(ms."total_minor"), 0)::bigint AS "receivable",
                COALESCE(SUM(ms."paid_minor"), 0)::bigint AS "received",
                COALESCE(SUM(ms."due_minor"), 0)::bigint AS "remaining"
         FROM "member_subscriptions" ms
         LEFT JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
         WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
           AND ms."currency" = $6
           AND ms."start_date" BETWEEN $3::date AND $4::date
         GROUP BY ms."plan_id", mp."name" ORDER BY "receivable" DESC, "plan_name" ASC`,
        [gymId, branchId, from, to, SALES_UNASSIGNED_PLAN_LABEL, activeCurrency],
      );
      const refByPlan: unknown = await runner.query(
        `SELECT COALESCE(p."plan_id", ms."plan_id") AS "plan_id", COALESCE(SUM(r."amount_minor"), 0)::bigint AS "refund_minor"
         FROM "payment_refunds" r
         INNER JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
         LEFT JOIN "member_subscriptions" ms ON ms."id" = p."subscription_id" AND ms."gym_id" = $1::uuid AND ms."branch_id" = $2::uuid AND ms."deleted_at" IS NULL
         WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
           AND r."currency" = $7
           AND r."status"::text = ANY($6::text[])
           AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5
         GROUP BY COALESCE(p."plan_id", ms."plan_id")`,
        [gymId, branchId, timezone, from, to, refStatuses, activeCurrency],
      );
      const totalRef: unknown = await runner.query(
        `SELECT COALESCE(SUM(r."amount_minor"), 0)::bigint AS "refund_minor"
         FROM "payment_refunds" r
         WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."deleted_at" IS NULL
           AND r."currency" = $7
           AND r."status"::text = ANY($6::text[])
           AND to_char(COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5`,
        [gymId, branchId, timezone, from, to, refStatuses, activeCurrency],
      );
      return [{ parsedCurrencies, activeCurrency }, sub, refByPlan, totalRef] as const;
    });

    const refMap = new Map<string, number>();
    for (const r of extractReturningRows<{ plan_id: string | null; refund_minor: string | number }>(refByPlanRaw)) {
      if (r.plan_id) refMap.set(r.plan_id, toNonNegInt(r.refund_minor));
    }
    const normSearch = search.trim().toLowerCase();
    const allItems: SalesMembershipReportItemWire[] = extractReturningRows<{
      plan_id: string; plan_name: string; total_members: number; active_members: number;
      receivable: string | number; received: string | number; remaining: string | number;
    }>(subRaw)
      .filter((r) => !normSearch || r.plan_name.toLowerCase().includes(normSearch))
      .map((r, idx) => {
        const receivable = toNonNegInt(r.receivable);
        const received = toNonNegInt(r.received);
        const refund = refMap.get(r.plan_id) ?? 0;
        return {
          id: idx + 1, name: r.plan_name, plan: r.plan_name,
          totalMembers: toNonNegInt(r.total_members), activeMembers: toNonNegInt(r.active_members),
          revenue: Math.max(0, received - refund), receivable, received, remaining: toNonNegInt(r.remaining), refund,
        };
      });
    const totalRefunds = normSearch
      ? allItems.reduce((s, i) => s + i.refund, 0)
      : toNonNegInt(extractReturningRows<{ refund_minor: string | number }>(totalRefRaw)[0]?.refund_minor);
    const totalReceived = allItems.reduce((s, i) => s + i.received, 0);
    const totals = {
      activeCount: allItems.reduce((s, i) => s + i.activeMembers, 0),
      revenue: Math.max(0, totalReceived - totalRefunds),
      totalReceivable: allItems.reduce((s, i) => s + i.receivable, 0),
      totalReceived, remaining: allItems.reduce((s, i) => s + i.remaining, 0), refunds: totalRefunds,
    };
    const start = (page - 1) * limit;
    return {
      report: allItems.slice(start, start + limit),
      totals,
      total: allItems.length,
      page,
      limit,
      currency: currencyMeta.activeCurrency,
      hasMixedCurrencies: currencyMeta.parsedCurrencies.length > 1,
      currencyTotals: currencyMeta.parsedCurrencies.map((c) => ({
        currency: String(c.currency),
        revenueMinor: String(c.revenue_minor ?? '0'),
        transactionCount: Number(c.transaction_count ?? 0),
      })),
    };
  }
}
