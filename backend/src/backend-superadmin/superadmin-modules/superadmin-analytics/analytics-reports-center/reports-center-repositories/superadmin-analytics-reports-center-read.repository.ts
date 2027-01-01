// RESPONSIBILITY: Parameterized fan-out-free PostgreSQL aggregations over MASTER_DB SaaS subscriptions and plans (Rules 0A.2, 7, 122).
// FLOW: QueryService -> ReadRepository -> dominant active currency + 3 LATERAL monthly aggregates -> RawRevenueReportRow[].

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { REPORTS_DEFAULT_CURRENCY } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-constants/superadmin-analytics-reports-center.constants';

import type { RawRevenueReportRow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';

const MONTHLY_NORM_SQL = `CASE WHEN p."billing_cycle" = 'ANNUAL' THEN ROUND(s."amount_minor"::numeric / 12) ELSE s."amount_minor" END`;

/** Read repository owning monthly revenue breakdown SQL queries (zero sibling TS imports). */
@Injectable()
export class SuperadminAnalyticsReportsCenterReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Resolves dominant active subscription currency (default INR) so multi-currency rows are never mixed. */
  async getDominantCurrency(): Promise<string> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(`
      SELECT "currency"
      FROM "platform_saas_subscriptions"
      WHERE "deleted_at" IS NULL AND "status" = 'ACTIVE'
      GROUP BY "currency"
      ORDER BY COUNT(*) DESC, "currency" ASC
      LIMIT 1
    `);
    const first = Array.isArray(rows) ? (rows[0] as { currency?: string } | undefined) : undefined;
    return first?.currency?.trim().toUpperCase() || REPORTS_DEFAULT_CURRENCY;
  }

  /** Builds contiguous UTC monthly revenue rows via 3 fan-out-free LATERAL subqueries. */
  async getMonthlyRevenueSeries(
    currency: string,
    seriesStart: Date,
    rangeEnd: Date,
  ): Promise<RawRevenueReportRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT
         to_char(gs.m_start AT TIME ZONE 'UTC', 'Mon YYYY') AS "month_label",
         COALESCE(act."mrr_minor", 0)::bigint::text AS "mrr_minor",
         COALESCE(nw."new_revenue_minor", 0)::bigint::text AS "new_revenue_minor",
         COALESCE(can."cancelled_revenue_minor", 0)::bigint::text AS "cancelled_revenue_minor",
         COALESCE(act."tenant_count", 0)::int AS "tenant_count"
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
         SELECT COALESCE(SUM(${MONTHLY_NORM_SQL}), 0) AS "new_revenue_minor"
         FROM "platform_saas_subscriptions" s
         LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."deleted_at" IS NULL
           AND s."status" <> 'TRIAL'
           AND s."currency" = $1
           AND s."starts_at" >= gs.m_start
           AND s."starts_at" < (gs.m_start + interval '1 month')
       ) nw ON true
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(${MONTHLY_NORM_SQL}), 0) AS "cancelled_revenue_minor"
         FROM "platform_saas_subscriptions" s
         LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."deleted_at" IS NULL
           AND s."status" = 'CANCELLED'
           AND s."currency" = $1
           AND s."updated_at" >= gs.m_start
           AND s."updated_at" < (gs.m_start + interval '1 month')
       ) can ON true
       ORDER BY gs.m_start ASC`,
      [currency, seriesStart.toISOString(), rangeEnd.toISOString()],
    );
    return Array.isArray(rows) ? (rows as RawRevenueReportRow[]) : [];
  }
}
