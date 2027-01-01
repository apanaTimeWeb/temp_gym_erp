// RESPONSIBILITY: Scoped read-only KPI count queries across members, staff, products, inquiries, attendance, and PT (Rules 0G, 7, 21, 71).
// FLOW: QueryService -> MetricsRepo -> TenantDataSourceManager -> TENANT_DB (parameterized SQL only).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { DASHBOARD_OVERVIEW_DEFAULTS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';
import { toNonNegativeInt } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';

import type {
  OverviewMetricsSnapshot,
  ResolvedDateWindow,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

/** Concern-split repository executing branch-scoped overview count queries. */
@Injectable()
export class ManagerDashboardOverviewMetricsRepository {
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

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findTenantTimezone(gymId: string): Promise<string> {
    const rows = await this.withRunner((query) =>
      query(
        `SELECT ts."business_timezone"
         FROM "tenant_settings" ts
         WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL
         ORDER BY ts."updated_at" DESC
         LIMIT 1`,
        [gymId],
      ),
    );
    const tz = (rows as Array<{ business_timezone?: string }>)[0]?.business_timezone;
    return tz && tz.trim().length > 0 ? tz.trim() : DASHBOARD_OVERVIEW_DEFAULTS.TIMEZONE;
  }

  /** Aggregates operational headcount, inventory, inquiry, attendance, frozen, and PT snapshots. */
  async fetchMetrics(
    gymId: string,
    branchId: string,
    win: ResolvedDateWindow,
  ): Promise<OverviewMetricsSnapshot> {
    const [memRes, staffRes, prodRes, inqRes, attRes, ptRes] = await this.withRunner(async (query) => {
      const mRes = await query(
        `SELECT
           COUNT(*)::int AS "total_members",
           COUNT(*) FILTER (WHERE m."status" = 'ACTIVE')::int AS "active_members",
           COUNT(*) FILTER (WHERE to_char(COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $3)::date), 'YYYY-MM') = $4)::int AS "new_this_month",
           COUNT(*) FILTER (WHERE m."status" = 'FROZEN')::int AS "frozen_count",
           COUNT(*) FILTER (WHERE m."status" IN ('EXPIRED', 'INACTIVE'))::int AS "churned_count"
         FROM "members" m
         WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL`,
        [gymId, branchId, win.timezone, win.monthPrefix],
      );
      const sRes = await query(
        `SELECT
           COUNT(*)::int AS "total_staff",
           COUNT(*) FILTER (WHERE s."status" = 'ACTIVE')::int AS "active_staff",
           COUNT(*) FILTER (WHERE s."status" = 'ACTIVE' AND UPPER(s."role_code") LIKE '%TRAINER%')::int AS "trainer_total"
         FROM "staff" s
         WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const prRes = await query(
        `SELECT
           COUNT(*)::int AS "total_products",
           COUNT(*) FILTER (WHERE p."is_active" = true AND p."stock_qty" <= p."reorder_threshold")::int AS "low_stock_count"
         FROM "store_products" p
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const iRes = await query(
        `SELECT
           COUNT(*)::int AS "total_inquiries",
           COUNT(*) FILTER (WHERE i."status" = 'NEW')::int AS "new_inquiries"
         FROM "inquiries" i
         WHERE i."gym_id" = $1::uuid AND i."branch_id" = $2::uuid AND i."deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const aRes = await query(
        `SELECT
           COUNT(*) FILTER (WHERE a."subject_type" = 'MEMBER' AND a."status" IN ('PRESENT', 'LATE'))::int AS "today_attendance",
           COUNT(*) FILTER (WHERE a."subject_type" = 'STAFF' AND a."status" IN ('PRESENT', 'LATE'))::int AS "trainer_present"
         FROM "attendance_records" a
         WHERE a."gym_id" = $1::uuid AND a."branch_id" = $2::uuid
           AND a."attendance_date" = $3::date AND a."deleted_at" IS NULL`,
        [gymId, branchId, win.todayDate],
      );
      const pRes = await query(
        `SELECT COALESCE(SUM(pt."amount_paid_minor"), 0)::bigint AS "pt_revenue_minor"
         FROM "pt_assignments" pt
         WHERE pt."gym_id" = $1::uuid AND pt."branch_id" = $2::uuid
           AND pt."deleted_at" IS NULL AND pt."status" <> 'CANCELLED'`,
        [gymId, branchId],
      );
      return [mRes, sRes, prRes, iRes, aRes, pRes] as const;
    });

    const mem = (memRes as Array<Record<string, unknown>>)[0] ?? {};
    const st = (staffRes as Array<Record<string, unknown>>)[0] ?? {};
    const pr = (prodRes as Array<Record<string, unknown>>)[0] ?? {};
    const iq = (inqRes as Array<Record<string, unknown>>)[0] ?? {};
    const at = (attRes as Array<Record<string, unknown>>)[0] ?? {};
    const pt = (ptRes as Array<Record<string, unknown>>)[0] ?? {};

    return {
      totalMembers: toNonNegativeInt(mem.total_members as number | string),
      activeMembers: toNonNegativeInt(mem.active_members as number | string),
      newMembersThisMonth: toNonNegativeInt(mem.new_this_month as number | string),
      frozenMembershipsCount: toNonNegativeInt(mem.frozen_count as number | string),
      churnedCount: toNonNegativeInt(mem.churned_count as number | string),
      totalStaff: toNonNegativeInt(st.total_staff as number | string),
      activeStaff: toNonNegativeInt(st.active_staff as number | string),
      trainerTotal: toNonNegativeInt(st.trainer_total as number | string),
      totalProducts: toNonNegativeInt(pr.total_products as number | string),
      lowStockCount: toNonNegativeInt(pr.low_stock_count as number | string),
      totalInquiries: toNonNegativeInt(iq.total_inquiries as number | string),
      newInquiries: toNonNegativeInt(iq.new_inquiries as number | string),
      todayAttendance: toNonNegativeInt(at.today_attendance as number | string),
      trainerPresent: toNonNegativeInt(at.trainer_present as number | string),
      totalPTRevenueMinor: toNonNegativeInt(pt.pt_revenue_minor as number | string),
    };
  }
}
