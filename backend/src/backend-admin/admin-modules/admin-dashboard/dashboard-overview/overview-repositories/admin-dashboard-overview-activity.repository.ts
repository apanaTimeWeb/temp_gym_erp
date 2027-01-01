// RESPONSIBILITY: Read-only TENANT_DB repository for plan breakdown, attendance metrics/trend, expiring memberships, and health alerts.
// FLOW: QueryService -> ActivityRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { DASHBOARD_LIMITS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';

import type {
  DashboardActivityBundle,
  ResolvedDashboardWindow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

/** Read-only repository powering dashboard activity charts, expiring queue, and alerts. */
@Injectable()
export class AdminDashboardOverviewActivityRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async fetchActivityBundle(
    gymId: string,
    window: ResolvedDashboardWindow,
    branchId?: string,
  ): Promise<DashboardActivityBundle> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const br = branchId ?? null;

      const planRows = extractReturningRows<{ plan: string; count: number }>(await runner.query(
        `SELECT mp."name" AS "plan", COUNT(*)::int AS "count"
         FROM "member_subscriptions" ms
         INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid
         WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid)
           AND ms."deleted_at" IS NULL AND ms."status" = 'ACTIVE'::"member_subs_status_enum"
         GROUP BY mp."name"
         ORDER BY "count" DESC, mp."name" ASC
         LIMIT $3::int`,
        [gymId, br, DASHBOARD_LIMITS.DEFAULT_LIST_LIMIT],
      ));

      const attendSummary = extractReturningRows<{ today_count: number; avg_count: number }>(await runner.query(
        `SELECT
           (SELECT COUNT(*)::int FROM "attendance_records" ar
             WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL
               AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum"
               AND ar."status" IN ('PRESENT'::"attend_status_enum", 'LATE'::"attend_status_enum")
               AND ar."attendance_date" = $3::date) AS "today_count",
           COALESCE((SELECT ROUND(AVG(d."cnt"))::int FROM (
             SELECT ar."attendance_date", COUNT(*)::int AS "cnt"
             FROM "attendance_records" ar
             WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL
               AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum"
               AND ar."status" IN ('PRESENT'::"attend_status_enum", 'LATE'::"attend_status_enum")
               AND ar."attendance_date" BETWEEN $4::date AND $5::date
             GROUP BY ar."attendance_date"
           ) d), 0)::int AS "avg_count"`,
        [gymId, br, window.todayDate, window.startDate, window.endDate],
      ))[0];

      const trendRows = extractReturningRows<{ date: string | Date; count: number }>(await runner.query(
        `SELECT ar."attendance_date" AS "date", COUNT(*)::int AS "count"
         FROM "attendance_records" ar
         WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL
           AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum"
           AND ar."status" IN ('PRESENT'::"attend_status_enum", 'LATE'::"attend_status_enum")
           AND ar."attendance_date" BETWEEN $3::date AND $4::date
         GROUP BY ar."attendance_date"
         ORDER BY ar."attendance_date" ASC
         LIMIT 31`,
        [gymId, br, window.startDate, window.endDate],
      ));

      const expiringWeekRow = extractReturningRows<{ cnt: number }>(await runner.query(
        `SELECT COUNT(*)::int AS "cnt"
         FROM "member_subscriptions" ms
         WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
           AND ms."status" = 'ACTIVE'::"member_subs_status_enum"
           AND ms."end_date" BETWEEN $3::date AND ($3::date + $4::int)`,
        [gymId, br, window.todayDate, DASHBOARD_LIMITS.EXPIRING_SOON_DAYS],
      ))[0];

      const expiringRows = extractReturningRows<Record<string, string | number | Date>>(await runner.query(
        `SELECT
           m."id",
           m."full_name" AS "name",
           b."name" AS "branch",
           mp."name" AS "plan",
           ms."end_date" AS "expiry_date",
           (ms."end_date" - $3::date)::int AS "days_left"
         FROM "member_subscriptions" ms
         INNER JOIN "members" m ON m."id" = ms."member_id" AND m."gym_id" = $1::uuid
         INNER JOIN "branches" b ON b."id" = ms."branch_id" AND b."gym_id" = $1::uuid
         INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid
         WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL
           AND ms."status" = 'ACTIVE'::"member_subs_status_enum"
           AND ms."end_date" BETWEEN $3::date AND ($3::date + $4::int)
         ORDER BY ms."end_date" ASC, m."full_name" ASC
         LIMIT $5::int`,
        [gymId, br, window.todayDate, DASHBOARD_LIMITS.EXPIRING_WINDOW_DAYS, DASHBOARD_LIMITS.DEFAULT_LIST_LIMIT],
      ));

      const alertRows = extractReturningRows<Record<string, string | Date>>(await runner.query(
        `SELECT "id", "message", "severity"::text AS "severity", "created_at" AS "date"
         FROM "gym_health_alerts"
         WHERE "gym_id" = $1::uuid AND ($2::uuid IS NULL OR "branch_id" = $2::uuid) AND "deleted_at" IS NULL
           AND "status" IN ('OPEN'::"gym_health_alert_status_enum", 'ACKNOWLEDGED'::"gym_health_alert_status_enum")
         ORDER BY "created_at" DESC
         LIMIT $3::int`,
        [gymId, br, DASHBOARD_LIMITS.DEFAULT_LIST_LIMIT],
      ));

      const fmtDate = (val: string | Date): string => (val instanceof Date ? val.toISOString().slice(0, 10) : String(val).slice(0, 10));
      const fmtIso = (val: string | Date): string => (val instanceof Date ? val.toISOString() : new Date(val).toISOString());

      return {
        membersByPlan: planRows.map((p) => ({ plan: p.plan, count: Number(p.count) })),
        todayAttendance: Number(attendSummary?.today_count ?? 0),
        avgAttendance: Number(attendSummary?.avg_count ?? 0),
        expiringThisWeek: Number(expiringWeekRow?.cnt ?? 0),
        expiringMemberships: expiringRows.map((e) => ({
          id: String(e['id'] ?? ''),
          name: String(e['name'] ?? ''),
          branch: String(e['branch'] ?? ''),
          plan: String(e['plan'] ?? ''),
          expiryDate: fmtDate(e['expiry_date'] as string | Date),
          daysLeft: Number(e['days_left'] ?? 0),
        })),
        attendanceTrend: trendRows.map((t) => ({ date: fmtDate(t.date), count: Number(t.count) })),
        systemAlerts: alertRows.map((a) => ({
          id: String(a['id'] ?? ''),
          message: String(a['message'] ?? ''),
          severity: String(a['severity'] ?? 'INFO'),
          date: fmtIso(a['date'] as string | Date),
        })),
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
