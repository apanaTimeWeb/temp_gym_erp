// RESPONSIBILITY: Read-only TENANT_DB repository attributing revenue, active subs, signups, and repeat-member renewals per plan (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { PLAN_REVENUE_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-constants/admin-finance-plan-revenue-analytics.constants';

import type {
  PlanRevenueDateWindow,
  PlanRevenueRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';

/** Read-only repository powering membership plan revenue attribution. */
@Injectable()
export class AdminFinancePlanRevenueAnalyticsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const row = extractReturningRows<{ business_timezone: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId],
        ),
      )[0];
      return row?.business_timezone?.trim() || PLAN_REVENUE_DEFAULTS.TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchPlanRevenueRows(gymId: string, window: PlanRevenueDateWindow): Promise<PlanRevenueRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          mp."id",
          mp."name" AS "plan_name",
          mp."tier"::text AS "tier",
          mp."currency",
          (SELECT COALESCE(SUM(ms."paid_minor"), 0)::text FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."plan_id" = mp."id" AND ms."deleted_at" IS NULL
              AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
              AND ms."start_date" BETWEEN $2::date AND $3::date) AS "total_revenue_minor",
          (SELECT COUNT(*)::int FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."plan_id" = mp."id" AND ms."deleted_at" IS NULL
              AND ms."status" = 'ACTIVE'::"member_subs_status_enum") AS "active_subscriptions",
          (SELECT COUNT(*)::int FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."plan_id" = mp."id" AND ms."deleted_at" IS NULL
              AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
              AND ms."start_date" BETWEEN $2::date AND $3::date) AS "new_signups",
          (SELECT COUNT(*)::int FROM (
            SELECT ms."member_id" FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."plan_id" = mp."id" AND ms."deleted_at" IS NULL
              AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
            GROUP BY ms."member_id"
          ) dm) AS "distinct_members",
          (SELECT COUNT(*)::int FROM (
            SELECT ms."member_id" FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."plan_id" = mp."id" AND ms."deleted_at" IS NULL
              AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
            GROUP BY ms."member_id"
            HAVING COUNT(*) >= 2
          ) rm) AS "repeat_members"
        FROM "membership_plans" mp
        WHERE mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
        ORDER BY mp."name" ASC
      `;
      const rows = extractReturningRows<Record<string, string | number>>(
        await runner.query(sql, [gymId, window.startDate, window.endDate]),
      );
      return rows.map((r) => ({
        id: String(r['id'] ?? ''),
        planName: String(r['plan_name'] ?? ''),
        tier: String(r['tier'] ?? 'BRONZE'),
        currency: String(r['currency'] ?? 'INR'),
        totalRevenueMinor: String(r['total_revenue_minor'] ?? '0'),
        activeSubscriptions: Number(r['active_subscriptions'] ?? 0),
        newSignups: Number(r['new_signups'] ?? 0),
        distinctMembers: Number(r['distinct_members'] ?? 0),
        repeatMembers: Number(r['repeat_members'] ?? 0),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
