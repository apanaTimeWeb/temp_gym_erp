// RESPONSIBILITY: Fan-out-free parameterized read queries joining live MASTER_DB tables for gyms-detail (Rules 7, 29, 39A, 92).
// FLOW: Orchestrator -> SuperadminGymsDetailReadRepository -> platform_gyms + lifecycle + subs + invoices + usage + tickets.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { GYM_DETAIL_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-constants/superadmin-gyms-detail.constants';

import type {
  GymDetailAggregateBundle,
  RawGymActivityRow,
  RawGymBillingSummaryRow,
  RawGymDetailRow,
  RawGymSubscriptionRow,
  RawGymSupportSummaryRow,
  RawGymUsageMeterRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

const EMPTY_BILLING: RawGymBillingSummaryRow = {
  failed_payments: 0,
  has_discount: false,
  next_due_at: null,
};

const EMPTY_SUPPORT: RawGymSupportSummaryRow = {
  open_tickets: 0,
  avg_response_hours: '0',
};

/** Read-only repository executing parameterized SQL directly against authorized MASTER_DB tables. */
@Injectable()
export class SuperadminGymsDetailReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /**
   * Loads gym profile, lifecycle events, subscription, invoice standing, usage meters, and support tickets.
   * @param gymId - Target platform_gyms UUID.
   * @returns Full GymDetailAggregateBundle with gym=null when missing or soft-deleted.
   */
  async fetchGymOverviewRows(gymId: string): Promise<GymDetailAggregateBundle> {
    const ds = await this.masterDb.getDataSource();
    const gymsRaw: unknown = await ds.query(
      `SELECT "id", "gym_name", "access_status", "subscription_state", "owner_name", "owner_email",
              "phone", "created_at", "address", "city", "state", "postal_code", "gst_number",
              "trial_ends_at", "member_count", "monthly_revenue_minor", "currency", "plan_label", "schema_version"
       FROM "platform_gyms"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       LIMIT 1`,
      [gymId],
    );
    const gym = extractReturningRows<RawGymDetailRow>(gymsRaw)[0] ?? null;
    if (!gym) {
      return {
        gym: null,
        activities: [],
        subscription: null,
        billing: EMPTY_BILLING,
        usageMeters: [],
        support: EMPTY_SUPPORT,
      };
    }

    const [actRaw, subRaw, billRaw, usageRaw, supportRaw]: unknown[] = await Promise.all([
      ds.query(
        `SELECT "event_type", "to_value", "created_at"
           FROM "platform_gym_lifecycle_events"
          WHERE "gym_id" = $1::uuid
          ORDER BY "created_at" DESC
          LIMIT $2`,
        [gymId, GYM_DETAIL_LIMITS.RECENT_ACTIVITY_LIMIT],
      ),
      ds.query(
        `SELECT
           p."name" AS "plan_name",
           p."billing_cycle"::text AS "billing_cycle",
           s."starts_at",
           s."expires_at",
           (CASE WHEN p."billing_cycle" = 'ANNUAL' THEN ROUND(s."amount_minor"::numeric / 12) ELSE s."amount_minor" END)::bigint::text AS "monthly_amount_minor",
           s."currency",
           p."member_limit",
           p."max_staff",
           p."db_limit_gb"::text AS "db_limit_gb",
           p."binary_limit_gb"::text AS "binary_limit_gb"
         FROM "platform_saas_subscriptions" s
         INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
         WHERE s."gym_id" = $1::uuid AND s."deleted_at" IS NULL
         ORDER BY
           CASE s."status"
             WHEN 'ACTIVE' THEN 0
             WHEN 'PAST_DUE' THEN 1
             WHEN 'TRIAL' THEN 2
             ELSE 3
           END,
           s."starts_at" DESC
         LIMIT 1`,
        [gymId],
      ),
      ds.query(
        `SELECT
           COUNT(*) FILTER (WHERE "status" IN ('OVERDUE', 'FAILED'))::int AS "failed_payments",
           COALESCE(BOOL_OR("discount_minor" > 0), false) AS "has_discount",
           MIN("due_at") FILTER (WHERE "status" IN ('ISSUED', 'OVERDUE') AND "due_at" IS NOT NULL) AS "next_due_at"
         FROM "platform_saas_invoices"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
        [gymId],
      ),
      ds.query(
        `SELECT DISTINCT ON ("metric_key")
           "metric_key",
           "metric_value"::bigint::text AS "metric_value"
         FROM "platform_usage_meters"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
         ORDER BY "metric_key" ASC, "period_date" DESC`,
        [gymId],
      ),
      ds.query(
        `SELECT
           COUNT(*) FILTER (WHERE "status" IN ('OPEN', 'IN_PROGRESS', 'WAITING'))::int AS "open_tickets",
           COALESCE(
             ROUND(AVG(EXTRACT(EPOCH FROM ("resolved_at" - "created_at")) / 3600.0)
               FILTER (WHERE "resolved_at" IS NOT NULL AND "status" IN ('RESOLVED', 'CLOSED'))::numeric, 1),
             0
           )::text AS "avg_response_hours"
         FROM "platform_support_tickets"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
        [gymId],
      ),
    ]);

    return {
      gym,
      activities: extractReturningRows<RawGymActivityRow>(actRaw),
      subscription: extractReturningRows<RawGymSubscriptionRow>(subRaw)[0] ?? null,
      billing: extractReturningRows<RawGymBillingSummaryRow>(billRaw)[0] ?? EMPTY_BILLING,
      usageMeters: extractReturningRows<RawGymUsageMeterRow>(usageRaw),
      support: extractReturningRows<RawGymSupportSummaryRow>(supportRaw)[0] ?? EMPTY_SUPPORT,
    };
  }
}
