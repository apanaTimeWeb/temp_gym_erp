// RESPONSIBILITY: Parameterized fan-out-free LATERAL chart series and breakdown queries for dashboard-overview (Rules 29, 92, 122).
// FLOW: QueryService -> MasterDataSourceProvider -> revenue/growth/tier/geography aggregates.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  RawDashboardGeoRevenueRow,
  RawDashboardGrowthSeriesRow,
  RawDashboardRevenueSeriesRow,
  RawDashboardTierRevenueRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

const MONTHLY_NORM_SQL = `CASE WHEN p."billing_cycle" = 'ANNUAL' THEN ROUND(s."amount_minor"::numeric / 12) ELSE s."amount_minor" END`;

/** Read-only repository powering dashboard area/bar/donut/geography charts without Cartesian fan-out. */
@Injectable()
export class SuperadminDashboardOverviewSeriesRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Builds contiguous UTC monthly MRR series (returns empty array when no active subs exist in window). */
  async getRevenueSeries(
    currency: string,
    seriesStart: Date,
    rangeEnd: Date,
    hasActiveSubs: boolean,
  ): Promise<RawDashboardRevenueSeriesRow[]> {
    if (!hasActiveSubs) return [];
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         to_char(gs.m_start AT TIME ZONE 'UTC', 'Mon YYYY') AS "month_label",
         COALESCE(act."mrr_minor", 0)::bigint::text AS "mrr_minor"
       FROM generate_series(
         date_trunc('month', $2::timestamptz AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
         date_trunc('month', ($3::timestamptz - interval '1 millisecond') AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
         interval '1 month'
       ) AS gs(m_start)
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(${MONTHLY_NORM_SQL}), 0) AS "mrr_minor"
         FROM "platform_saas_subscriptions" s
         LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."deleted_at" IS NULL
           AND s."status" = 'ACTIVE'
           AND s."currency" = $1
           AND s."starts_at" < (gs.m_start + interval '1 month')
           AND s."expires_at" >= gs.m_start
       ) act ON true
       ORDER BY gs.m_start ASC`,
      [currency, seriesStart.toISOString(), rangeEnd.toISOString()],
    );
    return extractReturningRows<RawDashboardRevenueSeriesRow>(raw);
  }

  /** Builds contiguous UTC monthly new-gym signup series (empty when platform has zero gyms). */
  async getGrowthSeries(
    seriesStart: Date,
    rangeEnd: Date,
    hasGyms: boolean,
  ): Promise<RawDashboardGrowthSeriesRow[]> {
    if (!hasGyms) return [];
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         to_char(gs.m_start AT TIME ZONE 'UTC', 'Mon YYYY') AS "month_label",
         COALESCE(cnt."gyms", 0)::int AS "gyms"
       FROM generate_series(
         date_trunc('month', $1::timestamptz AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
         date_trunc('month', ($2::timestamptz - interval '1 millisecond') AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
         interval '1 month'
       ) AS gs(m_start)
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS "gyms"
         FROM "platform_gyms" g
         WHERE g."deleted_at" IS NULL
           AND g."created_at" >= gs.m_start
           AND g."created_at" < (gs.m_start + interval '1 month')
       ) cnt ON true
       ORDER BY gs.m_start ASC`,
      [seriesStart.toISOString(), rangeEnd.toISOString()],
    );
    return extractReturningRows<RawDashboardGrowthSeriesRow>(raw);
  }

  /** Aggregates monthly-normalized active revenue grouped by SaaS plan tier. */
  async getTierRevenue(
    currency: string,
    rangeStart: Date,
    rangeEnd: Date,
  ): Promise<RawDashboardTierRevenueRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         p."name" AS "plan_name",
         COALESCE(SUM(${MONTHLY_NORM_SQL}), 0)::bigint::text AS "amount_minor",
         COUNT(DISTINCT s."gym_id")::int AS "tenant_count"
       FROM "platform_saas_subscriptions" s
       INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
       WHERE s."deleted_at" IS NULL
         AND s."status" = 'ACTIVE'
         AND s."currency" = $1
         AND s."starts_at" < $3::timestamptz
         AND s."expires_at" >= $2::timestamptz
       GROUP BY p."id", p."name"
       ORDER BY COALESCE(SUM(${MONTHLY_NORM_SQL}), 0) DESC, p."name" ASC`,
      [currency, rangeStart.toISOString(), rangeEnd.toISOString()],
    );
    return extractReturningRows<RawDashboardTierRevenueRow>(raw);
  }

  /** Aggregates monthly-normalized active revenue grouped by real gym state/city. */
  async getGeoRevenue(
    currency: string,
    rangeStart: Date,
    rangeEnd: Date,
  ): Promise<RawDashboardGeoRevenueRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         COALESCE(NULLIF(BTRIM(g."state"), ''), NULLIF(BTRIM(g."city"), ''), 'Unspecified') AS "region",
         COALESCE(SUM(${MONTHLY_NORM_SQL}), 0)::bigint::text AS "revenue_minor"
       FROM "platform_saas_subscriptions" s
       INNER JOIN "platform_gyms" g ON g."id" = s."gym_id"
       LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
       WHERE s."deleted_at" IS NULL
         AND g."deleted_at" IS NULL
         AND s."status" = 'ACTIVE'
         AND s."currency" = $1
         AND s."starts_at" < $3::timestamptz
         AND s."expires_at" >= $2::timestamptz
       GROUP BY "region"
       ORDER BY COALESCE(SUM(${MONTHLY_NORM_SQL}), 0) DESC, "region" ASC`,
      [currency, rangeStart.toISOString(), rangeEnd.toISOString()],
    );
    return extractReturningRows<RawDashboardGeoRevenueRow>(raw);
  }
}
