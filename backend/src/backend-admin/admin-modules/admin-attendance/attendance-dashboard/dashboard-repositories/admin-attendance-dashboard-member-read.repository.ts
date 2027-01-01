// RESPONSIBILITY: Parameterized TENANT_DB read queries for member attendance records, KPIs, trend, branch refs, and tenant TZ (Rules 7, 39B, 70, 118).
// FLOW: QueryService -> MemberReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero writes).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  ATTENDANCE_LIMITS,
  MemberAttendanceStatusFilter,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';

import type {
  AttendanceBranchRefWire,
  AttendanceDateWindow,
  AttendanceSummaryWire,
  AttendanceTrendPointWire,
  RawMemberAttendanceRow,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';
import type { EntityManager } from 'typeorm';

export interface MemberRecordsQueryInput {
  readonly gymId: string;
  readonly branchId?: string;
  readonly search?: string;
  readonly status?: MemberAttendanceStatusFilter;
  readonly window: AttendanceDateWindow;
  readonly page: number;
  readonly limit: number;
}

/** Concern-split read repository for member attendance analytics & branch references (Rule 7). */
@Injectable()
export class AdminAttendanceDashboardMemberReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (q: (sql: string, p?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, p) => runner.query(sql, p));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async getTenantTimezone(gymId: string, manager?: EntityManager): Promise<string> {
    const sql = `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`;
    if (manager) return extractReturningRows<{ business_timezone: string }>(await manager.query(sql, [gymId]))[0]?.business_timezone || ATTENDANCE_LIMITS.DEFAULT_TIMEZONE;
    return this.withRunner(async (q) => extractReturningRows<{ business_timezone: string }>(await q(sql, [gymId]))[0]?.business_timezone || ATTENDANCE_LIMITS.DEFAULT_TIMEZONE);
  }

  async findBranchRefs(gymId: string): Promise<AttendanceBranchRefWire[]> {
    const sql = `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL ORDER BY "name" ASC`;
    return this.withRunner(async (q) => extractReturningRows<AttendanceBranchRefWire>(await q(sql, [gymId])));
  }

  async existsActiveBranch(gymId: string, branchId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, branchId])).length > 0);
  }

  async findMemberRecords(input: MemberRecordsQueryInput): Promise<{ rows: RawMemberAttendanceRow[]; total: number }> {
    const params: unknown[] = [input.gymId, input.window.startDate, input.window.endDate];
    const where: string[] = [
      'a."gym_id" = $1::uuid', 'a."subject_type" = \'MEMBER\'', 'a."deleted_at" IS NULL',
      'a."attendance_date" >= $2::date', 'a."attendance_date" <= $3::date',
    ];
    if (input.branchId) { params.push(input.branchId); where.push(`a."branch_id" = $${params.length}::uuid`); }
    if (input.status && input.status !== MemberAttendanceStatusFilter.ALL) {
      params.push(input.status);
      where.push(`a."status" = $${params.length}::"attend_status_enum"`);
    }
    if (input.search) {
      const esc = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      where.push(`(m."full_name" ILIKE $${params.length} ESCAPE '\\' OR m."phone" ILIKE $${params.length} ESCAPE '\\')`);
    }
    const whereSql = where.join(' AND ');
    const joins = `
      INNER JOIN "members" m ON m."id" = a."subject_id" AND m."gym_id" = a."gym_id" AND m."deleted_at" IS NULL
      INNER JOIN "branches" b ON b."id" = a."branch_id" AND b."gym_id" = a."gym_id" AND b."deleted_at" IS NULL`;

    return this.withRunner(async (q) => {
      const total = Number(extractReturningRows<{ total: number }>(await q(`SELECT COUNT(*)::int AS "total" FROM "attendance_records" a ${joins} WHERE ${whereSql}`, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };
      const lp = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `
        SELECT a."id", a."subject_id" AS "member_id", m."full_name" AS "member_name", m."phone" AS "member_phone",
               a."branch_id", b."name" AS "branch_name", a."check_in_at", a."check_out_at", a."attendance_date",
               a."status", sub."plan_name", a."trainer_id", t."full_name" AS "trainer_name",
               a."session_type", a."check_in_method"
        FROM "attendance_records" a ${joins}
        LEFT JOIN "staff" t ON t."id" = a."trainer_id" AND t."gym_id" = a."gym_id" AND t."deleted_at" IS NULL
        LEFT JOIN LATERAL (
          SELECT mp."name" AS "plan_name" FROM "member_subscriptions" ms
          INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = a."gym_id"
          WHERE ms."gym_id" = a."gym_id" AND ms."member_id" = a."subject_id" AND ms."deleted_at" IS NULL
          ORDER BY (ms."status" = 'ACTIVE') DESC, ms."end_date" DESC LIMIT 1
        ) sub ON true
        WHERE ${whereSql}
        ORDER BY a."attendance_date" DESC, a."check_in_at" DESC NULLS LAST, a."id" ASC
        LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawMemberAttendanceRow>(await q(sql, lp)), total };
    });
  }

  async getSummary(gymId: string, branchId: string | undefined, w: AttendanceDateWindow): Promise<AttendanceSummaryWire> {
    const params: unknown[] = [gymId, w.startDate, w.endDate, w.today, w.monthStart, w.timezone];
    const brSql = branchId ? (() => { params.push(branchId); return ` AND "branch_id" = $${params.length}::uuid`; })() : '';
    const sql = `
      WITH win AS (
        SELECT COUNT(*)::int AS "total",
               COUNT(*) FILTER (WHERE "status" = 'PRESENT')::int AS "present",
               COUNT(*) FILTER (WHERE "status" = 'LATE')::int AS "late"
        FROM "attendance_records"
        WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "deleted_at" IS NULL
          AND "attendance_date" >= $2::date AND "attendance_date" <= $3::date${brSql}
      ),
      wk AS (
        SELECT COUNT(*) FILTER (WHERE "attendance_date" >= ($4::date - 6) AND "attendance_date" <= $4::date)::int AS "cur7",
               COUNT(*) FILTER (WHERE "attendance_date" >= ($4::date - 13) AND "attendance_date" <= ($4::date - 7))::int AS "prev7",
               COUNT(DISTINCT "subject_id") FILTER (WHERE "attendance_date" >= $5::date AND "attendance_date" <= $4::date)::int AS "uniq_mo"
        FROM "attendance_records"
        WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "deleted_at" IS NULL${brSql}
      ),
      peak AS (
        SELECT TO_CHAR("check_in_at" AT TIME ZONE $6, 'HH24:00') AS "hr"
        FROM "attendance_records"
        WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "deleted_at" IS NULL
          AND "check_in_at" IS NOT NULL AND "attendance_date" >= $2::date AND "attendance_date" <= $3::date${brSql}
        GROUP BY "hr" ORDER BY COUNT(*) DESC, "hr" ASC LIMIT 1
      )
      SELECT win."total", win."present", win."late", wk."cur7", wk."prev7", wk."uniq_mo",
             COALESCE((SELECT "hr" FROM peak), '—') AS "peak_hour"
      FROM win CROSS JOIN wk`;
    return this.withRunner(async (q) => {
      const r = extractReturningRows<{ total: number; present: number; late: number; cur7: number; prev7: number; uniq_mo: number; peak_hour: string }>(await q(sql, params))[0];
      const cur7 = Number(r?.cur7 ?? 0);
      const prev7 = Number(r?.prev7 ?? 0);
      return {
        todayTotal: Number(r?.total ?? 0),
        todayPresent: Number(r?.present ?? 0),
        todayLate: Number(r?.late ?? 0),
        weeklyAverage: Math.round((cur7 / 7) * 10) / 10,
        peakHour: r?.peak_hour || '—',
        trendVsLastWeek: prev7 === 0 ? 0 : Math.round(((cur7 - prev7) / prev7) * 1000) / 10,
        uniqueMembersThisMonth: Number(r?.uniq_mo ?? 0),
      };
    });
  }

  async getTrend(gymId: string, branchId: string | undefined, w: AttendanceDateWindow): Promise<AttendanceTrendPointWire[]> {
    const params: unknown[] = [gymId, w.startDate, w.endDate];
    const brSql = branchId ? (() => { params.push(branchId); return ` AND "branch_id" = $${params.length}::uuid`; })() : '';
    const sql = `
      SELECT TO_CHAR("attendance_date", 'YYYY-MM-DD') AS "date", COUNT(*)::int AS "count"
      FROM "attendance_records"
      WHERE "gym_id" = $1::uuid AND "subject_type" = 'MEMBER' AND "deleted_at" IS NULL
        AND "attendance_date" >= $2::date AND "attendance_date" <= $3::date${brSql}
      GROUP BY "attendance_date" ORDER BY "attendance_date" ASC`;
    return this.withRunner(async (q) => extractReturningRows<{ date: string; count: number }>(await q(sql, params)).map((r) => ({ date: r.date, count: Number(r.count) })));
  }
}
