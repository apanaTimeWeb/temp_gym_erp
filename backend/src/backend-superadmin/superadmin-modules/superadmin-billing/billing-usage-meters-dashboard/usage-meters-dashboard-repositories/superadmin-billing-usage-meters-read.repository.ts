// RESPONSIBILITY: Read-only MASTER_DB aggregation of daily counters (SUM) and gauges (latest snapshot) joined with plan quotas (Rules 7, 70, 71, 94).
// FLOW: QueryService -> ReadRepository -> platform_usage_meters + platform_gyms + platform_saas_subscriptions + platform_saas_plans.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  NormalizedUsageDateBounds,
  RawUsageMeterAggregateRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

/** Read repository separating cumulative counter sums from point-in-time gauge snapshots. */
@Injectable()
export class SuperadminBillingUsageMetersReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries paginated per-tenant usage meter aggregates strictly within [fromDate, toDate]. */
  async listAggregated(
    bounds: NormalizedUsageDateBounds,
    page: number,
    limit: number,
  ): Promise<{ rows: RawUsageMeterAggregateRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(DISTINCT m."gym_id")::bigint AS "total"
       FROM "platform_usage_meters" m
       INNER JOIN "platform_gyms" g ON g."id" = m."gym_id" AND g."deleted_at" IS NULL
       WHERE m."deleted_at" IS NULL
         AND m."period_date" >= $1::date
         AND m."period_date" <= $2::date`,
      [bounds.fromDate, bounds.toDate],
    );
    const total = Number(extractReturningRows<{ total: string | number }>(countRaw)[0]?.total ?? 0);
    if (total === 0) return { rows: [], total: 0 };

    const offset = (page - 1) * limit;
    const rowsRaw: unknown = await ds.query(
      `WITH filtered AS (
         SELECT m."gym_id", m."metric_key", m."metric_value", m."period_date"
         FROM "platform_usage_meters" m
         WHERE m."deleted_at" IS NULL
           AND m."period_date" >= $1::date
           AND m."period_date" <= $2::date
       ),
       counters AS (
         SELECT
           "gym_id",
           MAX("period_date") AS "max_period_date",
           COALESCE(SUM("metric_value") FILTER (WHERE "metric_key" = 'sms_sent'), 0)::bigint AS "sms_sent",
           COALESCE(SUM("metric_value") FILTER (WHERE "metric_key" = 'whatsapp_sent'), 0)::bigint AS "whatsapp_sent",
           COALESCE(SUM("metric_value") FILTER (WHERE "metric_key" = 'emails_sent'), 0)::bigint AS "emails_sent",
           COALESCE(SUM("metric_value") FILTER (WHERE "metric_key" = 'api_calls'), 0)::bigint AS "api_calls"
         FROM filtered
         GROUP BY "gym_id"
       ),
       latest_raw AS (
         SELECT DISTINCT ON ("gym_id", "metric_key")
           "gym_id", "metric_key", "metric_value"
         FROM filtered
         WHERE "metric_key" IN (
           'sms_limit', 'whatsapp_limit', 'email_limit', 'api_calls_limit',
           'db_mb', 'media_mb', 'active_members', 'total_members', 'staff_count'
         )
         ORDER BY "gym_id", "metric_key", "period_date" DESC
       ),
       gauges AS (
         SELECT
           "gym_id",
           COALESCE(MAX("metric_value") FILTER (WHERE "metric_key" = 'sms_limit'), 0)::bigint AS "sms_limit",
           COALESCE(MAX("metric_value") FILTER (WHERE "metric_key" = 'whatsapp_limit'), 0)::bigint AS "whatsapp_limit",
           COALESCE(MAX("metric_value") FILTER (WHERE "metric_key" = 'email_limit'), 0)::bigint AS "email_limit",
           MAX("metric_value") FILTER (WHERE "metric_key" = 'api_calls_limit') AS "api_calls_limit",
           COALESCE(MAX("metric_value") FILTER (WHERE "metric_key" = 'db_mb'), 0)::bigint AS "db_mb",
           COALESCE(MAX("metric_value") FILTER (WHERE "metric_key" = 'media_mb'), 0)::bigint AS "media_mb",
           MAX("metric_value") FILTER (WHERE "metric_key" = 'active_members') AS "active_members",
           MAX("metric_value") FILTER (WHERE "metric_key" = 'total_members') AS "total_members",
           COALESCE(MAX("metric_value") FILTER (WHERE "metric_key" = 'staff_count'), 0)::bigint AS "staff_count"
         FROM latest_raw
         GROUP BY "gym_id"
       )
       SELECT
         g."id" AS "gym_id",
         g."gym_name",
         g."member_count" AS "gym_member_count",
         c."sms_sent",
         COALESCE(ga."sms_limit", 0)::bigint AS "sms_limit",
         c."whatsapp_sent",
         COALESCE(ga."whatsapp_limit", 0)::bigint AS "whatsapp_limit",
         c."emails_sent",
         COALESCE(ga."email_limit", 0)::bigint AS "email_limit",
         c."api_calls",
         ga."api_calls_limit",
         COALESCE(ga."db_mb", 0)::bigint AS "db_mb",
         COALESCE(ga."media_mb", 0)::bigint AS "media_mb",
         ga."active_members",
         ga."total_members",
         COALESCE(ga."staff_count", 0)::bigint AS "staff_count",
         COALESCE(sub."member_limit", 0)::integer AS "member_limit",
         COALESCE(sub."max_staff", 0)::integer AS "staff_limit",
         COALESCE(sub."storage_limit_gb", 0)::numeric(10, 2) AS "storage_limit_gb",
         COALESCE((sub."expires_at" AT TIME ZONE 'UTC')::date, c."max_period_date", (NOW() AT TIME ZONE 'UTC')::date)::text AS "billing_cycle_end"
       FROM counters c
       INNER JOIN "platform_gyms" g ON g."id" = c."gym_id" AND g."deleted_at" IS NULL
       LEFT JOIN gauges ga ON ga."gym_id" = c."gym_id"
       LEFT JOIN LATERAL (
         SELECT
           s."expires_at",
           p."member_limit",
           p."max_staff",
           (COALESCE(p."db_limit_gb", 0) + COALESCE(p."binary_limit_gb", 0)) AS "storage_limit_gb"
         FROM "platform_saas_subscriptions" s
         INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."gym_id" = g."id"
           AND s."deleted_at" IS NULL
           AND s."status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')
         ORDER BY s."expires_at" DESC
         LIMIT 1
       ) sub ON true
       ORDER BY g."gym_name" ASC, g."id" ASC
       LIMIT $3 OFFSET $4`,
      [bounds.fromDate, bounds.toDate, limit, offset],
    );
    return { rows: extractReturningRows<RawUsageMeterAggregateRow>(rowsRaw), total };
  }
}
