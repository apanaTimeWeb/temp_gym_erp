// RESPONSIBILITY: Read-only TENANT_DB repository executing fan-out-free LATERAL staff performance aggregates (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { HR_PERF_DEFAULTS } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';

import type {
  HrPerfDateWindow,
  HrPerfRawRow,
  HrPerfSortDir,
  HrPerfSortKey,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';

const SORT_SQL: Readonly<Record<HrPerfSortKey, string>> = {
  name: 's."full_name"',
  role: 's."role_code"',
  sessionsTaken: 'COALESCE(sess."sessions_taken", 0)',
  membersAdded: 'COALESCE(madd."members_added", 0)',
  attendancePct: 'COALESCE(att."attendance_pct", 0)',
  rating: 'COALESCE(rat."avg_rating", 0)',
};

/** Read-only repository computing real completed coaching sessions, PT assignments, and staff attendance percentage. */
@Injectable()
export class AdminHrPerformanceAnalyticsReadRepository {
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
      return row?.business_timezone?.trim() || HR_PERF_DEFAULTS.TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async existsBranch(gymId: string, branchId: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<{ ok: number }>(
        await runner.query(
          `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL AND "is_active" = true LIMIT 1`,
          [gymId, branchId],
        ),
      ).length > 0;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchStaffPerformance(
    gymId: string,
    w: HrPerfDateWindow,
    opts: { branchId?: string; search?: string; sortKey: HrPerfSortKey; sortDir: HrPerfSortDir },
  ): Promise<HrPerfRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_REPORT_MS}`);
      const orderExpr = SORT_SQL[opts.sortKey] ?? SORT_SQL.attendancePct;
      const orderDir = opts.sortDir === 'asc' ? 'ASC' : 'DESC';
      const sql = `
        SELECT
          s."id",
          s."full_name" AS "name",
          s."role_code" AS "role",
          COALESCE(b."name", '') AS "branch_name",
          COALESCE(sess."sessions_taken", 0)::int AS "sessions_taken",
          COALESCE(pta."pt_assignments_count", 0)::int AS "pt_assignments_count",
          COALESCE(madd."members_added", 0)::int AS "members_added",
          COALESCE(att."logs_count", 0)::int AS "attendance_logs_count",
          COALESCE(att."attendance_pct", 0)::float8 AS "attendance_pct",
          COALESCE(rat."rating_count", 0)::int AS "rating_count",
          COALESCE(rat."avg_rating", 0)::float8 AS "avg_rating"
        FROM "staff" s
        LEFT JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id" AND b."deleted_at" IS NULL
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "sessions_taken"
          FROM "coaching_sessions" cs
          WHERE cs."gym_id" = s."gym_id" AND cs."trainer_staff_id" = s."id" AND cs."deleted_at" IS NULL
            AND cs."status" = 'COMPLETED'::"coach_sess_status_enum"
            AND (cs."scheduled_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
        ) sess ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "pt_assignments_count"
          FROM "pt_assignments" pa
          WHERE pa."gym_id" = s."gym_id" AND pa."trainer_staff_id" = s."id" AND pa."deleted_at" IS NULL
            AND pa."status" <> 'CANCELLED'::"pt_assignments_status_enum"
            AND (pa."created_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
        ) pta ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "members_added"
          FROM "members" m
          WHERE m."gym_id" = s."gym_id" AND m."added_by" = s."id" AND m."deleted_at" IS NULL
            AND COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $5)::date) BETWEEN $3::date AND $4::date
        ) madd ON true
        LEFT JOIN LATERAL (
          SELECT
            COUNT(*)::int AS "rating_count",
            COALESCE(ROUND(AVG(sr."rating_score")::numeric, 1)::float8, 0) AS "avg_rating"
          FROM "staff_ratings" sr
          WHERE sr."gym_id" = s."gym_id" AND sr."staff_id" = s."id" AND sr."deleted_at" IS NULL
            AND (sr."rated_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
        ) rat ON true
        LEFT JOIN LATERAL (
          SELECT
            COUNT(*)::int AS "logs_count",
            COALESCE(
              ROUND(
                (COUNT(*) FILTER (WHERE ar."status" IN ('PRESENT'::"attend_status_enum", 'LATE'::"attend_status_enum"))::numeric / NULLIF(COUNT(*), 0)) * 100,
                1
              )::float8,
              0
            ) AS "attendance_pct"
          FROM "attendance_records" ar
          WHERE ar."gym_id" = s."gym_id" AND ar."subject_type" = 'STAFF'::"attend_subject_type_enum"
            AND ar."subject_id" = s."id" AND ar."deleted_at" IS NULL
            AND ar."attendance_date" BETWEEN $3::date AND $4::date
        ) att ON true
        WHERE s."gym_id" = $1::uuid AND s."deleted_at" IS NULL
          AND s."status" <> 'TERMINATED'::"staff_status_enum"
          AND ($2::uuid IS NULL OR s."primary_branch_id" = $2::uuid)
          AND ($6::text IS NULL OR s."full_name" ILIKE '%' || $6 || '%' ESCAPE '\\' OR s."role_code" ILIKE '%' || $6 || '%' ESCAPE '\\' OR COALESCE(b."name", '') ILIKE '%' || $6 || '%' ESCAPE '\\')
        ORDER BY ${orderExpr} ${orderDir}, s."full_name" ASC, s."id" ASC
      `;
      const escapedSearch = opts.search ? opts.search.replace(/[\\%_]/g, '\\$&') : null;
      const rows = extractReturningRows<Record<string, unknown>>(
        await runner.query(sql, [gymId, opts.branchId ?? null, w.startDate, w.endDate, w.timezone, escapedSearch]),
      );
      return rows.map((r) => ({
        id: String(r['id'] ?? ''),
        name: String(r['name'] ?? ''),
        role: String(r['role'] ?? ''),
        branchName: String(r['branch_name'] ?? ''),
        sessionsTaken: Number(r['sessions_taken'] ?? 0),
        ptAssignmentsCount: Number(r['pt_assignments_count'] ?? 0),
        membersAdded: Number(r['members_added'] ?? 0),
        attendanceLogsCount: Number(r['attendance_logs_count'] ?? 0),
        attendancePct: Number(r['attendance_pct'] ?? 0),
        ratingCount: Number(r['rating_count'] ?? 0),
        avgRating: Number(r['avg_rating'] ?? 0),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
