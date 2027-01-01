// RESPONSIBILITY: Scoped TENANT_DB read repository for attendance list, stats, history & tenant TZ (Rules 7, 39A, 56, 70, 89).
// FLOW: QueryService/Orchestrator -> ReadRepository -> TENANT_DB parameterized SELECT (statement_timeout enforced).
import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  ATTENDANCE_LIMITS,
  type DbSubjectType,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';

import type {
  AttendanceDateWindow,
  AttendanceListFilter,
  AttendanceStatsWire,
  RawAttendanceRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';
import type { EntityManager } from 'typeorm';

const BASE_JOINS = `
  LEFT JOIN "members" m ON a."subject_type" = 'MEMBER' AND m."id" = a."subject_id" AND m."gym_id" = a."gym_id" AND m."deleted_at" IS NULL
  LEFT JOIN "staff" s ON a."subject_type" = 'STAFF' AND s."id" = a."subject_id" AND s."gym_id" = a."gym_id" AND s."deleted_at" IS NULL
  LEFT JOIN "staff" t ON t."id" = a."trainer_id" AND t."gym_id" = a."gym_id" AND t."deleted_at" IS NULL`;

const SELECT_COLS = `
  a."id", a."subject_type", a."subject_id", to_char(a."attendance_date", 'YYYY-MM-DD') AS "attendance_date",
  a."status", a."check_in_at", a."check_out_at", a."session_type", a."check_in_method",
  a."trainer_id", t."full_name" AS "trainer_name", m."full_name" AS "member_name", s."full_name" AS "staff_name"`;

@Injectable()
export class ManagerAttendanceTrackingReadRepository {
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

  async findPaginated(filter: AttendanceListFilter): Promise<{ rows: RawAttendanceRow[]; total: number }> {
    const params: unknown[] = [filter.gymId];
    const where: string[] = ['a."gym_id" = $1::uuid', 'a."deleted_at" IS NULL'];
    if (filter.date) { params.push(filter.date); where.push(`a."attendance_date" = $${params.length}::date`); }
    if (filter.startDate) { params.push(filter.startDate); where.push(`a."attendance_date" >= $${params.length}::date`); }
    if (filter.endDate) { params.push(filter.endDate); where.push(`a."attendance_date" <= $${params.length}::date`); }
    if (filter.month) { params.push(`${filter.month}-01`); where.push(`date_trunc('month', a."attendance_date") = date_trunc('month', $${params.length}::date)`); }
    if (filter.type) { params.push(filter.type); where.push(`a."subject_type" = $${params.length}::"attend_subject_type_enum"`); }
    if (filter.status) { params.push(filter.status); where.push(`a."status" = $${params.length}::"attend_status_enum"`); }
    if (filter.search && filter.search.trim().length > 0) {
      const esc = filter.search.trim().replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      where.push(`(COALESCE(m."full_name",'') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(s."full_name",'') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(m."phone",'') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(s."phone",'') ILIKE $${params.length} ESCAPE '\\')`);
    }
    const whereSql = where.join(' AND ');
    return this.withRunner(async (q) => {
      const total = Number(extractReturningRows<{ total: number }>(await q(`SELECT COUNT(*)::int AS "total" FROM "attendance_records" a ${BASE_JOINS} WHERE ${whereSql}`, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };
      const dataParams = [...params, filter.limit, (filter.page - 1) * filter.limit];
      const rows = extractReturningRows<RawAttendanceRow>(await q(
        `SELECT ${SELECT_COLS} FROM "attendance_records" a ${BASE_JOINS} WHERE ${whereSql} ORDER BY a."attendance_date" DESC, a."check_in_at" DESC NULLS LAST, a."id" DESC LIMIT $${dataParams.length - 1}::int OFFSET $${dataParams.length}::int`,
        dataParams,
      ));
      return { rows, total };
    });
  }

  async getStats(gymId: string, w: AttendanceDateWindow): Promise<AttendanceStatsWire> {
    const sql = `
      SELECT
        COUNT(*) FILTER (WHERE "status" IN ('PRESENT', 'LATE'))::int AS "total",
        COUNT(*) FILTER (WHERE "subject_type" = 'MEMBER' AND "status" IN ('PRESENT', 'LATE'))::int AS "members",
        COUNT(*) FILTER (WHERE "subject_type" = 'STAFF' AND "status" IN ('PRESENT', 'LATE'))::int AS "staff"
      FROM "attendance_records"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "attendance_date" >= $2::date AND "attendance_date" <= $3::date`;
    return this.withRunner(async (q) => {
      const r = extractReturningRows<{ total: number; members: number; staff: number }>(await q(sql, [gymId, w.startDate, w.endDate]))[0];
      return { totalCheckIns: Number(r?.total ?? 0), memberCheckIns: Number(r?.members ?? 0), staffCheckIns: Number(r?.staff ?? 0) };
    });
  }

  async findHistory(gymId: string, userId: string, type: DbSubjectType, month?: string): Promise<RawAttendanceRow[]> {
    const params: unknown[] = [gymId, userId, type];
    let monthSql = '';
    if (month) { params.push(`${month}-01`); monthSql = ` AND date_trunc('month', a."attendance_date") = date_trunc('month', $${params.length}::date)`; }
    const sql = `SELECT ${SELECT_COLS} FROM "attendance_records" a ${BASE_JOINS} WHERE a."gym_id" = $1::uuid AND a."subject_id" = $2::uuid AND a."subject_type" = $3::"attend_subject_type_enum" AND a."deleted_at" IS NULL${monthSql} ORDER BY a."attendance_date" DESC, a."id" DESC`;
    return this.withRunner(async (q) => extractReturningRows<RawAttendanceRow>(await q(sql, params)));
  }

  async findById(gymId: string, id: string, manager?: EntityManager): Promise<RawAttendanceRow | null> {
    const sql = `SELECT ${SELECT_COLS} FROM "attendance_records" a ${BASE_JOINS} WHERE a."gym_id" = $1::uuid AND a."id" = $2::uuid AND a."deleted_at" IS NULL LIMIT 1`;
    if (manager) return extractReturningRows<RawAttendanceRow>(await manager.query(sql, [gymId, id]))[0] ?? null;
    return this.withRunner(async (q) => extractReturningRows<RawAttendanceRow>(await q(sql, [gymId, id]))[0] ?? null);
  }
}
