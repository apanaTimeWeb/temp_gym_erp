// RESPONSIBILITY: Parameterized read-only SQL queries over MASTER_DB cancellation subscriptions joined with gyms, plans, and lifecycle events (Rules 0A.2, 7, 122).
// FLOW: QueryService -> ReadRepository -> LATERAL latest reason -> RawCancellationReportRow[].

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { CANCELLATIONS_MAX_ROWS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-constants/superadmin-analytics-reports-cancellations.constants';

import type {
  CancellationReportFilter,
  RawCancellationReportRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';

function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Read repository owning churn/cancellation ledger queries (zero sibling TS imports). */
@Injectable()
export class SuperadminAnalyticsReportsCancellationsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries cancelled subscriptions in [rangeStart, rangeEnd) with latest lifecycle reason (includes soft-deleted gyms). */
  async listCancellations(filter: CancellationReportFilter): Promise<RawCancellationReportRow[]> {
    const dataSource = await this.masterDb.getDataSource();
    const params: unknown[] = [filter.rangeStart.toISOString(), filter.rangeEnd.toISOString()];
    const clauses: string[] = [
      `s."deleted_at" IS NULL`,
      `s."status" = 'CANCELLED'`,
      `s."updated_at" >= $1::timestamptz`,
      `s."updated_at" < $2::timestamptz`,
    ];

    if (filter.search) {
      params.push(`%${escapeLikePattern(filter.search)}%`);
      const idx = params.length;
      clauses.push(
        `(COALESCE(g."gym_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(g."owner_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(evt."reason", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(p."name", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    if (filter.plan && filter.plan.toUpperCase() !== 'ALL') {
      params.push(`%${escapeLikePattern(filter.plan)}%`);
      const idx = params.length;
      clauses.push(
        `(COALESCE(p."name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(p."code", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(g."plan_label", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    params.push(CANCELLATIONS_MAX_ROWS);
    const limitIdx = params.length;

    const rows: unknown = await dataSource.query(
      `SELECT
         s."id",
         g."gym_name",
         g."owner_name",
         p."name" AS "plan_name",
         g."plan_label",
         s."updated_at" AS "cancelled_at",
         evt."reason",
         (CASE WHEN p."billing_cycle" = 'ANNUAL' THEN ROUND(s."amount_minor"::numeric / 12) ELSE s."amount_minor" END)::bigint::text AS "mrr_minor",
         GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (s."updated_at" - s."starts_at")) / 86400))::int AS "days_active"
       FROM "platform_saas_subscriptions" s
       LEFT JOIN "platform_gyms" g ON g."id" = s."gym_id"
       LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
       LEFT JOIN LATERAL (
         SELECT e."reason"
         FROM "platform_gym_lifecycle_events" e
         WHERE e."gym_id" = s."gym_id"
           AND (e."to_value" = 'CANCELLED' OR e."event_type" IN ('STATUS_CHANGE', 'ACCESS_CHANGE'))
           AND e."reason" IS NOT NULL
         ORDER BY e."created_at" DESC
         LIMIT 1
       ) evt ON true
       WHERE ${clauses.join(' AND ')}
       ORDER BY s."updated_at" DESC, s."id" ASC
       LIMIT $${limitIdx}`,
      params,
    );

    return Array.isArray(rows) ? (rows as RawCancellationReportRow[]) : [];
  }
}
