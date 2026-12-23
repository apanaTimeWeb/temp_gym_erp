// RESPONSIBILITY: Parameterized fan-out-free MASTER_DB telemetry queries for tenant health scoring (Rules 0A.2, 7).
// FLOW: QueryService -> ReadRepository -> 5 independent LATERAL subqueries -> RawTenantHealthRow[].

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { HEALTH_MAX_ROWS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-constants/superadmin-analytics-reports-health.constants';

import type {
  HealthReportFilter,
  RawTenantHealthRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Read repository aggregating live per-gym health signals without cross-module TS imports or fan-out. */
@Injectable()
export class SuperadminAnalyticsReportsHealthReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries non-deleted gyms with latest subscription, overdue invoices, last login, open tickets, and period usage meters. */
  async listTenantHealth(filter: HealthReportFilter): Promise<RawTenantHealthRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const params: unknown[] = [filter.startDate, filter.endDate];
    const clauses: string[] = [`g."deleted_at" IS NULL`];

    if (filter.search) {
      params.push(`%${escapeLikePattern(filter.search)}%`);
      const idx = params.length;
      clauses.push(
        `(COALESCE(g."gym_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(sub."plan_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(g."plan_label", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    if (filter.plan && filter.plan.toUpperCase() !== 'ALL') {
      params.push(`%${escapeLikePattern(filter.plan)}%`);
      const idx = params.length;
      clauses.push(
        `(COALESCE(sub."plan_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(sub."plan_code", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(g."plan_label", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    params.push(HEALTH_MAX_ROWS);
    const limitIdx = params.length;

    const rows: unknown = await dataSource.query(
      `SELECT
         g."id",
         g."gym_name",
         sub."plan_name",
         g."plan_label",
         g."access_status"::text AS "access_status",
         g."subscription_state"::text AS "subscription_state",
         sub."sub_status"::text AS "sub_status",
         GREATEST(0, g."member_count")::int AS "member_count",
         to_char(sess."last_login_at" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "last_login_date",
         COALESCE(inv."overdue_count", 0)::int AS "overdue_invoices",
         COALESCE(tkt."open_tickets", 0)::int AS "open_tickets",
         COALESCE(usg."used_metrics", 0)::int AS "used_metrics",
         (SELECT COUNT(DISTINCT u2."metric_key")::int
          FROM "platform_usage_meters" u2
          WHERE u2."deleted_at" IS NULL
            AND u2."period_date" >= $1::date
            AND u2."period_date" <= $2::date) AS "total_metrics"
       FROM "platform_gyms" g
       LEFT JOIN LATERAL (
         SELECT
           s."status" AS "sub_status",
           p."name" AS "plan_name",
           p."code" AS "plan_code"
         FROM "platform_saas_subscriptions" s
         LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."gym_id" = g."id" AND s."deleted_at" IS NULL
         ORDER BY s."updated_at" DESC, s."created_at" DESC
         LIMIT 1
       ) sub ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (
           WHERE i."status" = 'OVERDUE'
              OR (i."status" = 'ISSUED' AND i."due_at" IS NOT NULL AND i."due_at" < now())
         )::int AS "overdue_count"
         FROM "platform_saas_invoices" i
         WHERE i."gym_id" = g."id" AND i."deleted_at" IS NULL
       ) inv ON true
       LEFT JOIN LATERAL (
         SELECT MAX(ds."created_at") AS "last_login_at"
         FROM "auth_user_tenant_memberships" m
         INNER JOIN "auth_device_sessions" ds ON ds."user_id" = m."user_id"
         WHERE m."gym_id" = g."id"
           AND m."deleted_at" IS NULL
           AND ds."deleted_at" IS NULL
       ) sess ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS "open_tickets"
         FROM "platform_support_tickets" t
         WHERE t."gym_id" = g."id"
           AND t."deleted_at" IS NULL
           AND t."status" IN ('OPEN', 'IN_PROGRESS', 'WAITING')
       ) tkt ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(DISTINCT u."metric_key")::int AS "used_metrics"
         FROM "platform_usage_meters" u
         WHERE u."gym_id" = g."id"
           AND u."deleted_at" IS NULL
           AND u."period_date" >= $1::date
           AND u."period_date" <= $2::date
       ) usg ON true
       WHERE ${clauses.join(' AND ')}
       ORDER BY g."gym_name" ASC, g."id" ASC
       LIMIT $${limitIdx}`,
      params,
    );

    return Array.isArray(rows) ? (rows as RawTenantHealthRow[]) : [];
  }
}
