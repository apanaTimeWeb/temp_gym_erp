// RESPONSIBILITY: Read-only TENANT_DB repository for tenant timezone, branch existence check, and operational counts (Rules 7, 39B, 70).
// FLOW: QueryService -> CountsRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { DASHBOARD_LIMITS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';

import type {
  DashboardCountsRow,
  ResolvedDashboardWindow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

/** Read-only repository for tenant settings, branch scope validation, and core KPI counts. */
@Injectable()
export class AdminDashboardOverviewCountsRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT "business_timezone"
        FROM "tenant_settings"
        WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL
        LIMIT 1
      `;
      const row = extractReturningRows<{ business_timezone: string }>(await runner.query(sql, [gymId]))[0];
      return row?.business_timezone?.trim() || DASHBOARD_LIMITS.DEFAULT_TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async existsBranch(gymId: string, branchId: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT 1 AS "ok"
        FROM "branches"
        WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL
        LIMIT 1
      `;
      return extractReturningRows<{ ok: number }>(await runner.query(sql, [gymId, branchId])).length > 0;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchOperationalCounts(
    gymId: string,
    window: ResolvedDashboardWindow,
    branchId?: string,
  ): Promise<DashboardCountsRow> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const params: unknown[] = [
        gymId,
        branchId ?? null,
        window.startDate,
        window.endDate,
        window.todayDate,
        window.timezone,
        DASHBOARD_LIMITS.LOW_STOCK_THRESHOLD,
        DASHBOARD_LIMITS.EXPIRING_WINDOW_DAYS,
      ];
      const sql = `
        SELECT
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL) AS "total_members",
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
              AND m."status" = 'ACTIVE'::"members_status_enum") AS "active_members",
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
              AND m."status" = 'EXPIRED'::"members_status_enum") AS "expired_members",
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
              AND (m."cached_due_minor" > 0 OR EXISTS (
                SELECT 1 FROM "member_subscriptions" ms
                WHERE ms."member_id" = m."id" AND ms."gym_id" = $1::uuid AND ms."deleted_at" IS NULL
                  AND ms."status" = 'PENDING'::"member_subs_status_enum"
              ))) AS "pending_members",
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
              AND (m."created_at" AT TIME ZONE $6)::date BETWEEN $3::date AND $4::date) AS "new_members_in_period",
          (SELECT COUNT(*)::int FROM "staff" s
            WHERE s."gym_id" = $1::uuid AND ($2::uuid IS NULL OR s."primary_branch_id" = $2::uuid) AND s."deleted_at" IS NULL) AS "total_staff",
          (SELECT COUNT(*)::int FROM "staff" s
            WHERE s."gym_id" = $1::uuid AND ($2::uuid IS NULL OR s."primary_branch_id" = $2::uuid) AND s."deleted_at" IS NULL
              AND s."status" = 'ACTIVE'::"staff_status_enum") AS "active_staff",
          (SELECT COUNT(*)::int FROM "store_products" sp
            WHERE sp."gym_id" = $1::uuid AND ($2::uuid IS NULL OR sp."branch_id" = $2::uuid) AND sp."deleted_at" IS NULL AND sp."is_active" = true) AS "total_products",
          (SELECT COUNT(*)::int FROM "store_products" sp
            WHERE sp."gym_id" = $1::uuid AND ($2::uuid IS NULL OR sp."branch_id" = $2::uuid) AND sp."deleted_at" IS NULL AND sp."is_active" = true
              AND sp."stock_qty" <= $7::int) AS "low_stock_count",
          (SELECT COUNT(*)::int FROM "inquiries" i
            WHERE i."gym_id" = $1::uuid AND ($2::uuid IS NULL OR i."branch_id" = $2::uuid) AND i."deleted_at" IS NULL) AS "total_inquiries",
          (SELECT COUNT(*)::int FROM "inquiries" i
            WHERE i."gym_id" = $1::uuid AND ($2::uuid IS NULL OR i."branch_id" = $2::uuid) AND i."deleted_at" IS NULL
              AND (i."created_at" AT TIME ZONE $6)::date BETWEEN $3::date AND $4::date) AS "new_inquiries",
          (SELECT COUNT(*)::int FROM "inquiries" i
            WHERE i."gym_id" = $1::uuid AND ($2::uuid IS NULL OR i."branch_id" = $2::uuid) AND i."deleted_at" IS NULL
              AND i."status" IN ('NEW'::"inquiries_status_enum", 'CONTACTED'::"inquiries_status_enum", 'TRIAL_BOOKED'::"inquiries_status_enum")) AS "total_inquiries_open",
          (SELECT COUNT(*)::int FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
              AND ms."start_date" <= $4::date AND ms."end_date" >= $3::date) AS "total_subs_in_period",
          (SELECT COUNT(*)::int FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
              AND ms."status" = 'CANCELLED'::"member_subs_status_enum"
              AND (ms."updated_at" AT TIME ZONE $6)::date BETWEEN $3::date AND $4::date) AS "cancelled_subs_in_period",
          (SELECT COUNT(DISTINCT ms."member_id")::int FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
              AND ms."status" = 'ACTIVE'::"member_subs_status_enum" AND ms."end_date" >= $5::date) AS "retained_subs_count",
          (SELECT COUNT(*)::int FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
              AND ms."status" = 'ACTIVE'::"member_subs_status_enum"
              AND ms."end_date" BETWEEN $5::date AND ($5::date + $8::int)) AS "renewals_pending"
      `;
      const r = extractReturningRows<Record<string, number>>(await runner.query(sql, params))[0] ?? {};
      return {
        totalMembers: Number(r['total_members'] ?? 0),
        activeMembers: Number(r['active_members'] ?? 0),
        expiredMembers: Number(r['expired_members'] ?? 0),
        pendingMembers: Number(r['pending_members'] ?? 0),
        newMembersInPeriod: Number(r['new_members_in_period'] ?? 0),
        totalStaff: Number(r['total_staff'] ?? 0),
        activeStaff: Number(r['active_staff'] ?? 0),
        totalProducts: Number(r['total_products'] ?? 0),
        lowStockCount: Number(r['low_stock_count'] ?? 0),
        totalInquiries: Number(r['total_inquiries'] ?? 0),
        newInquiries: Number(r['new_inquiries'] ?? 0),
        totalInquiriesOpen: Number(r['total_inquiries_open'] ?? 0),
        totalSubsInPeriod: Number(r['total_subs_in_period'] ?? 0),
        cancelledSubsInPeriod: Number(r['cancelled_subs_in_period'] ?? 0),
        retainedSubsCount: Number(r['retained_subs_count'] ?? 0),
        renewalsPending: Number(r['renewals_pending'] ?? 0),
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
