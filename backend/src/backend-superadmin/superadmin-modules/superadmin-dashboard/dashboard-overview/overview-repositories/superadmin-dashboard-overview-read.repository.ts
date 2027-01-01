// RESPONSIBILITY: Parameterized read repository for platform gym counts, invoice receivables, window MRR, and recent onboards (Rules 29, 80, 92, 122).
// FLOW: QueryService -> MasterDataSourceProvider -> authorized read-only MASTER_DB queries.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { DASHBOARD_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';

import type {
  RawDashboardCountsRow,
  RawDashboardRecentGymRow,
  RawDashboardWindowRevenueRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

const MONTHLY_NORM_SQL = `CASE WHEN p."billing_cycle" = 'ANNUAL' THEN ROUND(s."amount_minor"::numeric / 12) ELSE s."amount_minor" END`;

/** Read-only repository powering KPI counters, window MRR, and recent tenant onboards. */
@Injectable()
export class SuperadminDashboardOverviewReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /**
   * Fetches live gym counts, dominant currency, earliest subscription date, and invoice totals.
   * @param referenceCurrency - Fallback currency when no active subscriptions exist.
   * @returns Single aggregate snapshot row from MASTER_DB.
   */
  async getCountsAndMeta(referenceCurrency: string): Promise<RawDashboardCountsRow> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         COALESCE(
           (SELECT s."currency" FROM "platform_saas_subscriptions" s
             INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
             WHERE s."deleted_at" IS NULL AND s."status" = 'ACTIVE'
             GROUP BY s."currency" ORDER BY COUNT(*) DESC, s."currency" ASC LIMIT 1),
           $1
         ) AS "currency",
         (SELECT MIN(s."starts_at") FROM "platform_saas_subscriptions" s
           INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
           WHERE s."deleted_at" IS NULL) AS "earliest_start",
         (SELECT COUNT(*)::int FROM "platform_gyms" WHERE "deleted_at" IS NULL) AS "total_gyms",
         (SELECT COUNT(*)::int FROM "platform_gyms" WHERE "deleted_at" IS NULL AND "access_status" = 'ACTIVE' AND "subscription_state" = 'ACTIVE') AS "active_gyms",
         (SELECT COUNT(*)::int FROM "platform_gyms" WHERE "deleted_at" IS NULL AND ("access_status" = 'INACTIVE' OR "provisioning_status" = 'SUSPENDED')) AS "suspended_gyms",
         (SELECT COUNT(*)::int FROM "platform_gyms" WHERE "deleted_at" IS NULL AND "access_status" = 'ACTIVE' AND "subscription_state" = 'TRIAL') AS "trial_gyms",
         (SELECT COUNT(*)::int FROM "platform_gyms" WHERE "deleted_at" IS NULL AND "subscription_state" IN ('CANCELLED', 'EXPIRED')) AS "cancelled_gyms",
         (SELECT COALESCE(SUM("member_count"), 0)::bigint::text FROM "platform_gyms" WHERE "deleted_at" IS NULL) AS "total_end_users",
         (SELECT COUNT(*)::int FROM "platform_gyms"
           WHERE "deleted_at" IS NULL AND "access_status" = 'ACTIVE' AND "subscription_state" = 'TRIAL'
             AND "trial_ends_at" >= NOW()
             AND "trial_ends_at" < NOW() + ($2::int * interval '1 day')) AS "trials_expiring_7d",
         (SELECT COUNT(*)::int FROM "platform_saas_invoices"
           WHERE "deleted_at" IS NULL AND "status" = 'OVERDUE') AS "overdue_invoices_count",
         (SELECT COALESCE(SUM("total_minor"), 0)::bigint::text FROM "platform_saas_invoices"
           WHERE "deleted_at" IS NULL AND "currency" = COALESCE(
             (SELECT "currency" FROM "platform_saas_subscriptions"
               WHERE "deleted_at" IS NULL AND "status" = 'ACTIVE'
               GROUP BY "currency" ORDER BY COUNT(*) DESC, "currency" ASC LIMIT 1),
             $1
           ) AND "status" IN ('DRAFT', 'ISSUED', 'OVERDUE')) AS "pending_revenue_minor"`,
      [referenceCurrency, DASHBOARD_LIMITS.TRIALS_EXPIRING_DAYS],
    );
    return (
      extractReturningRows<RawDashboardCountsRow>(raw)[0] ?? {
        currency: referenceCurrency,
        earliest_start: null,
        total_gyms: 0,
        active_gyms: 0,
        suspended_gyms: 0,
        trial_gyms: 0,
        cancelled_gyms: 0,
        total_end_users: '0',
        trials_expiring_7d: 0,
        overdue_invoices_count: 0,
        pending_revenue_minor: '0',
      }
    );
  }

  /** Computes normalized MRR minor units and distinct active paying gyms for [start, end). */
  async getWindowRevenue(
    currency: string,
    start: Date,
    end: Date,
  ): Promise<RawDashboardWindowRevenueRow> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         COALESCE(SUM(${MONTHLY_NORM_SQL}), 0)::bigint::text AS "mrr_minor",
         COUNT(DISTINCT s."gym_id")::int AS "active_paying_tenants"
       FROM "platform_saas_subscriptions" s
       INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
       LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
       WHERE s."deleted_at" IS NULL
         AND s."status" = 'ACTIVE'
         AND s."currency" = $1
         AND s."starts_at" < $3::timestamptz
         AND s."expires_at" >= $2::timestamptz`,
      [currency, start.toISOString(), end.toISOString()],
    );
    return (
      extractReturningRows<RawDashboardWindowRevenueRow>(raw)[0] ?? {
        mrr_minor: '0',
        active_paying_tenants: 0,
      }
    );
  }

  /** Returns latest non-deleted tenant onboardings bounded by RECENT_ONBOARDS_LIMIT. */
  async getRecentOnboards(): Promise<RawDashboardRecentGymRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         g."id",
         g."gym_name",
         g."owner_name",
         g."owner_email",
         g."phone",
         g."access_status",
         g."subscription_state",
         g."provisioning_status",
         g."plan_label",
         g."created_at",
         g."member_count",
         g."monthly_revenue_minor"::bigint::text AS "monthly_revenue_minor",
         g."currency",
         g."schema_version",
         g."city",
         g."state",
         g."gst_number",
         g."trial_ends_at"
       FROM "platform_gyms" g
       WHERE g."deleted_at" IS NULL
       ORDER BY g."created_at" DESC, g."id" DESC
       LIMIT $1`,
      [DASHBOARD_LIMITS.RECENT_ONBOARDS_LIMIT],
    );
    return extractReturningRows<RawDashboardRecentGymRow>(raw);
  }
}
