// RESPONSIBILITY: Concern-split read repository for growth series, plan/status distributions, recent members/payments, and expiring/due lists (Rules 7, 21, 71, 109).
// FLOW: QueryService -> ListsRepo -> TenantDataSourceManager -> TENANT_DB (parameterized SQL only).
import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { DASHBOARD_OVERVIEW_DEFAULTS, DASHBOARD_OVERVIEW_LIMITS, DASHBOARD_SETTLED_PAYMENT_STATUSES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';
import { addDaysCivil, shiftMonthPrefix, toNonNegativeInt } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';

import type { OverviewListsSnapshot, ResolvedDateWindow } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

const LATEST_SUB_CTE = `
  WITH latest_sub AS (
    SELECT DISTINCT ON (s."member_id") s."member_id", s."plan_id", s."end_date", s."status" AS "sub_status"
    FROM "member_subscriptions" s
    WHERE s."gym_id" = $1::uuid AND s."branch_id" = $2::uuid AND s."deleted_at" IS NULL
    ORDER BY s."member_id", s."end_date" DESC, s."updated_at" DESC
  )
`;

function toSafeIso(value: unknown): string {
  if (value === null || value === undefined) return '';
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/** Concern-split repository fetching dashboard charts and summary table slices. */
@Injectable()
export class ManagerDashboardOverviewListsRepository {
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

  async fetchLists(
    gymId: string, branchId: string, win: ResolvedDateWindow, search: string | undefined, page: number, limit: number,
  ): Promise<OverviewListsSnapshot> {
    const earliestMonth = shiftMonthPrefix(win.todayDate, -(DASHBOARD_OVERVIEW_LIMITS.CHART_MONTHS_WINDOW - 1));
    const expiryUpper = addDaysCivil(win.todayDate, DASHBOARD_OVERVIEW_LIMITS.EXPIRING_WINDOW_DAYS);
    const recentVals: unknown[] = [gymId, branchId];
    const searchPred = search
      ? (() => {
          recentVals.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
          return `AND (m."full_name" ILIKE $${recentVals.length} ESCAPE '\\' OR COALESCE(p."name", '') ILIKE $${recentVals.length} ESCAPE '\\')`;
        })()
      : '';
    const pageVals = [...recentVals, limit, (page - 1) * limit];

    const [growthRes, byPlanRes, byStatusRes, recentCountRes, recentRowsRes, payRowsRes, dueRowsRes, expRowsRes] =
      await this.withRunner(async (q) => {
        const growth = await q(
          `SELECT to_char(COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $3)::date), 'YYYY-MM') AS "ym", COUNT(*)::int AS "cnt"
           FROM "members" m
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
             AND to_char(COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $3)::date), 'YYYY-MM') >= $4
           GROUP BY "ym"`,
          [gymId, branchId, win.timezone, earliestMonth],
        );
        const byPlan = await q(
          `${LATEST_SUB_CTE}
           SELECT COALESCE(p."name", 'UNSPECIFIED') AS "plan", COUNT(*)::int AS "cnt"
           FROM "members" m
           LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
           LEFT JOIN "membership_plans" p ON p."id" = ls."plan_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
           GROUP BY "plan" ORDER BY "cnt" DESC`,
          [gymId, branchId],
        );
        const byStatus = await q(
          `SELECT
             COUNT(*) FILTER (WHERE m."status" = 'ACTIVE')::int AS "active",
             COUNT(*) FILTER (WHERE m."status" = 'FROZEN')::int AS "pending",
             COUNT(*) FILTER (WHERE m."status" IN ('EXPIRED', 'INACTIVE'))::int AS "expired"
           FROM "members" m
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL`,
          [gymId, branchId],
        );
        const recentCount = await q(
          `${LATEST_SUB_CTE}
           SELECT COUNT(*)::int AS "total"
           FROM "members" m
           LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
           LEFT JOIN "membership_plans" p ON p."id" = ls."plan_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL ${searchPred}`,
          recentVals,
        );
        const recentRows = await q(
          `${LATEST_SUB_CTE}
           SELECT m."id", m."full_name" AS "name", COALESCE(p."name", 'UNSPECIFIED') AS "plan",
                  m."status"::text AS "status", COALESCE(m."joined_date"::text, m."created_at"::date::text) AS "join_date",
                  GREATEST(0, COALESCE(m."cached_paid_minor", 0))::bigint AS "paid_minor"
           FROM "members" m
           LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
           LEFT JOIN "membership_plans" p ON p."id" = ls."plan_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL ${searchPred}
           ORDER BY m."created_at" DESC, m."id" DESC
           LIMIT $${pageVals.length - 1}::int OFFSET $${pageVals.length}::int`,
          pageVals,
        );
        const payRows = await q(
          `SELECT p."id", COALESCE(p."invoice_number", p."reference_code", '') AS "invoice_number",
                  p."amount_minor", p."method"::text AS "method",
                  COALESCE(p."paid_at", p."created_at") AS "paid_at",
                  COALESCE(m."full_name", 'UNSPECIFIED') AS "member_name"
           FROM "payments" p
           LEFT JOIN "members" m ON m."id" = p."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
           WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
             AND p."status"::text = ANY($3::text[])
           ORDER BY COALESCE(p."paid_at", p."created_at") DESC, p."id" DESC
           LIMIT $4::int`,
          [gymId, branchId, [...DASHBOARD_SETTLED_PAYMENT_STATUSES], DASHBOARD_OVERVIEW_LIMITS.RECENT_PAYMENTS_LIMIT],
        );
        const dueRows = await q(
          `${LATEST_SUB_CTE}
           SELECT m."id", m."full_name" AS "name",
                  GREATEST(0, m."cached_due_minor")::bigint AS "pending_minor",
                  COALESCE(ls."end_date"::text, '') AS "expiry_date"
           FROM "members" m
           LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
             AND m."cached_due_minor" > 0
           ORDER BY m."cached_due_minor" DESC, m."id" ASC
           LIMIT $3::int`,
          [gymId, branchId, DASHBOARD_OVERVIEW_LIMITS.PENDING_LIST_LIMIT],
        );
        const expRows = await q(
          `${LATEST_SUB_CTE}
           SELECT m."id", m."full_name" AS "name",
                  GREATEST(0, COALESCE(m."cached_due_minor", 0))::bigint AS "pending_minor",
                  ls."end_date"::text AS "expiry_date"
           FROM "members" m
           INNER JOIN latest_sub ls ON ls."member_id" = m."id"
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
             AND ls."sub_status" = 'ACTIVE' AND ls."end_date" BETWEEN $3::date AND $4::date
           ORDER BY ls."end_date" ASC, m."id" ASC
           LIMIT $5::int`,
          [gymId, branchId, win.todayDate, expiryUpper, DASHBOARD_OVERVIEW_LIMITS.EXPIRING_LIST_LIMIT],
        );
        return [growth, byPlan, byStatus, recentCount, recentRows, payRows, dueRows, expRows] as const;
      });

    const growthMap = new Map<string, number>();
    for (const r of growthRes as Array<{ ym: string; cnt: number | string }>) growthMap.set(r.ym, toNonNegativeInt(r.cnt));
    const stRow = (byStatusRes as Array<Record<string, unknown>>)[0] ?? {};

    return {
      memberGrowth: Array.from({ length: DASHBOARD_OVERVIEW_LIMITS.CHART_MONTHS_WINDOW }, (_, idx) => {
        const ym = shiftMonthPrefix(win.todayDate, idx - (DASHBOARD_OVERVIEW_LIMITS.CHART_MONTHS_WINDOW - 1));
        return { month: ym, count: growthMap.get(ym) ?? 0 };
      }),
      membersByPlan: (byPlanRes as Array<{ plan: string; cnt: number | string }>).map((r) => ({
        plan: r.plan || DASHBOARD_OVERVIEW_DEFAULTS.UNSPECIFIED_PLAN,
        count: toNonNegativeInt(r.cnt),
      })),
      membersByStatus: {
        active: toNonNegativeInt(stRow.active as number | string),
        pending: toNonNegativeInt(stRow.pending as number | string),
        expired: toNonNegativeInt(stRow.expired as number | string),
      },
      totalRecentMembers: toNonNegativeInt((recentCountRes as Array<{ total?: number | string }>)[0]?.total),
      recentMembers: (recentRowsRes as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id), name: String(r.name), plan: String(r.plan || DASHBOARD_OVERVIEW_DEFAULTS.UNSPECIFIED_PLAN),
        status: String(r.status), joinDate: String(r.join_date ?? ''), paidAmount: toNonNegativeInt(r.paid_minor as number | string),
      })),
      recentPayments: (payRowsRes as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id), invoiceNumber: String(r.invoice_number ?? ''), amount: toNonNegativeInt(r.amount_minor as number | string),
        method: String(r.method), paidAt: toSafeIso(r.paid_at), member: { name: String(r.member_name || DASHBOARD_OVERVIEW_DEFAULTS.UNSPECIFIED_MEMBER) },
      })),
      pendingPaymentsList: (dueRowsRes as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id), name: String(r.name), pendingAmount: toNonNegativeInt(r.pending_minor as number | string), expiryDate: String(r.expiry_date ?? ''),
      })),
      expiringMemberships: (expRowsRes as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id), name: String(r.name), pendingAmount: toNonNegativeInt(r.pending_minor as number | string), expiryDate: String(r.expiry_date ?? ''),
      })),
    };
  }
}
