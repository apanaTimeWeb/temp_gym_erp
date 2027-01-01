// RESPONSIBILITY: Read-only parameterized PostgreSQL aggregations over MASTER_DB.platform_saas_subscriptions and platform_saas_plans (Rules 0A.2, 7, 122).
// FLOW: QueryService -> ReadRepository -> LATERAL fan-out-free aggregates -> raw typed rows (zero sibling TS imports).

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { ANALYTICS_DEFAULT_CURRENCY } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-constants/superadmin-analytics-dashboard.constants';

import type {
  RawAnalyticsMonthlyRow,
  RawAnalyticsPlanRevenueRow,
  RawAnalyticsWindowSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

const MONTHLY_NORM_SQL = `CASE WHEN p."billing_cycle" = 'ANNUAL' THEN ROUND(s."amount_minor"::numeric / 12) ELSE s."amount_minor" END`;

/** Read repository aggregating live SaaS revenue KPIs without cross-module TS imports or Cartesian fan-out. */
@Injectable()
export class SuperadminAnalyticsDashboardReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Resolves dominant active subscription currency (default INR) and earliest subscription month. */
  async getMetaBounds(): Promise<{ currency: string; earliestSubMonth: Date | null }> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(`
      SELECT
        (SELECT s."currency"
         FROM "platform_saas_subscriptions" s
         INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
         WHERE s."deleted_at" IS NULL AND s."status" = 'ACTIVE'
         GROUP BY s."currency"
         ORDER BY COUNT(*) DESC, s."currency" ASC
         LIMIT 1) AS "currency",
        (SELECT MIN(s."starts_at")
         FROM "platform_saas_subscriptions" s
         INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
         WHERE s."deleted_at" IS NULL) AS "earliest_start"
    `);
    const first = Array.isArray(rows)
      ? (rows[0] as { currency: string | null; earliest_start: Date | string | null } | undefined)
      : undefined;
    const rawStart = first?.earliest_start;
    return {
      currency: first?.currency?.trim().toUpperCase() || ANALYTICS_DEFAULT_CURRENCY,
      earliestSubMonth: rawStart
        ? rawStart instanceof Date
          ? rawStart
          : new Date(rawStart)
        : null,
    };
  }

  /** Computes normalized MRR minor units, active paying gyms, and cancelled gyms inside [start, end). */
  async getWindowSummary(
    currency: string,
    start: Date,
    end: Date,
  ): Promise<RawAnalyticsWindowSummary> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         (SELECT COALESCE(SUM(${MONTHLY_NORM_SQL}), 0)::bigint::text
          FROM "platform_saas_subscriptions" s
          INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
          LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
          WHERE s."deleted_at" IS NULL
            AND s."status" = 'ACTIVE'
            AND s."currency" = $1
            AND s."starts_at" < $3::timestamptz
            AND s."expires_at" >= $2::timestamptz) AS "mrr_minor",
         (SELECT COUNT(DISTINCT s."gym_id")::int
          FROM "platform_saas_subscriptions" s
          INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
          WHERE s."deleted_at" IS NULL
            AND s."status" = 'ACTIVE'
            AND s."currency" = $1
            AND s."starts_at" < $3::timestamptz
            AND s."expires_at" >= $2::timestamptz) AS "active_tenants",
         (SELECT COUNT(DISTINCT s."gym_id")::int
          FROM "platform_saas_subscriptions" s
          INNER JOIN "platform_gyms" g ON g."id" = s."gym_id" AND g."deleted_at" IS NULL
          WHERE s."deleted_at" IS NULL
            AND s."status" = 'CANCELLED'
            AND s."currency" = $1
            AND s."updated_at" >= $2::timestamptz
            AND s."updated_at" < $3::timestamptz) AS "cancelled_tenants"`,
      [currency, start.toISOString(), end.toISOString()],
    );
    const first = Array.isArray(rows)
      ? (rows[0] as RawAnalyticsWindowSummary | undefined)
      : undefined;
    return first ?? { mrr_minor: '0', active_tenants: 0, cancelled_tenants: 0 };
  }

  /** Builds contiguous UTC monthly series using fan-out-free LATERAL aggregates. */
  async getMonthlySeries(
    currency: string,
    seriesStart: Date,
    rangeEnd: Date,
  ): Promise<RawAnalyticsMonthlyRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         to_char(gs.m_start AT TIME ZONE 'UTC', 'Mon YYYY') AS "month_label",
         COALESCE(act."mrr_minor", 0)::bigint::text AS "mrr_minor",
         COALESCE(act."tenant_count", 0)::int AS "tenant_count",
         COALESCE(can."cancelled_count", 0)::int AS "cancelled_count"
       FROM generate_series(
         date_trunc('month', $2::timestamptz AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
         date_trunc('month', ($3::timestamptz - interval '1 millisecond') AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
         interval '1 month'
       ) AS gs(m_start)
       LEFT JOIN LATERAL (
         SELECT
           COALESCE(SUM(${MONTHLY_NORM_SQL}), 0) AS "mrr_minor",
           COUNT(DISTINCT s."gym_id") AS "tenant_count"
         FROM "platform_saas_subscriptions" s
         LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."deleted_at" IS NULL
           AND s."status" = 'ACTIVE'
           AND s."currency" = $1
           AND s."starts_at" < (gs.m_start + interval '1 month')
           AND s."expires_at" >= gs.m_start
       ) act ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(DISTINCT s."gym_id") AS "cancelled_count"
         FROM "platform_saas_subscriptions" s
         WHERE s."deleted_at" IS NULL
           AND s."status" = 'CANCELLED'
           AND s."currency" = $1
           AND s."updated_at" >= gs.m_start
           AND s."updated_at" < (gs.m_start + interval '1 month')
       ) can ON true
       ORDER BY gs.m_start ASC`,
      [currency, seriesStart.toISOString(), rangeEnd.toISOString()],
    );
    return Array.isArray(rows) ? (rows as RawAnalyticsMonthlyRow[]) : [];
  }

  /** Aggregates monthly-normalized active subscription revenue grouped by SaaS plan. */
  async getPlanRevenue(
    currency: string,
    rangeStart: Date,
    rangeEnd: Date,
  ): Promise<RawAnalyticsPlanRevenueRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         p."name" AS "plan_name",
         COALESCE(SUM(${MONTHLY_NORM_SQL}), 0)::bigint::text AS "revenue_minor",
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
    return Array.isArray(rows) ? (rows as RawAnalyticsPlanRevenueRow[]) : [];
  }
}
