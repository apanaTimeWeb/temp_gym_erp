// RESPONSIBILITY: Parameterized TENANT_DB read queries for staff attendance logs, counts, roster options, and branch/staff lookup checks (Rules 7, 39B, 70).
// FLOW: QueryService/Orchestrator -> StaffReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero writes).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  StaffAttendanceShift,
  StaffRoleFilter,
  StaffStatusFilter,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import { normalizeStaffRole } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-domain/admin-attendance-dashboard.domain';

import type {
  RawStaffAttendanceRow,
  StaffAttendanceListData,
  StaffOptionWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';
import type { EntityManager } from 'typeorm';

export interface StaffRecordsQueryInput {
  readonly gymId: string;
  readonly search?: string;
  readonly role?: StaffRoleFilter;
  readonly branchName?: string;
  readonly status?: StaffStatusFilter;
  readonly date?: string;
  readonly page: number;
  readonly limit: number;
}

/** Concern-split read repository for staff attendance logs & roster options (Rule 7). */
@Injectable()
export class AdminAttendanceDashboardStaffReadRepository {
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

  async findStaffRecords(
    input: StaffRecordsQueryInput,
  ): Promise<{ rows: RawStaffAttendanceRow[]; total: number; counts: StaffAttendanceListData['counts'] }> {
    const baseParams: unknown[] = [input.gymId];
    const baseWhere: string[] = ['a."gym_id" = $1::uuid', 'a."subject_type" = \'STAFF\'', 'a."deleted_at" IS NULL'];
    if (input.date) { baseParams.push(input.date); baseWhere.push(`a."attendance_date" = $${baseParams.length}::date`); }

    const params: unknown[] = [...baseParams];
    const where: string[] = [...baseWhere];
    if (input.role === StaffRoleFilter.MANAGER) {
      where.push(`UPPER(COALESCE(a."staff_role_label", s."role_code", '')) LIKE '%MANAGER%'`);
    } else if (input.role === StaffRoleFilter.STAFF) {
      where.push(`UPPER(COALESCE(a."staff_role_label", s."role_code", '')) NOT LIKE '%MANAGER%'`);
    }
    if (input.branchName && input.branchName.toUpperCase() !== 'ALL') {
      params.push(input.branchName);
      where.push(`LOWER(b."name") = LOWER($${params.length})`);
    }
    if (input.status && input.status !== StaffStatusFilter.ALL) {
      params.push(input.status);
      where.push(`a."status" = $${params.length}::"attend_status_enum"`);
    }
    if (input.search) {
      const esc = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      where.push(`(s."full_name" ILIKE $${params.length} ESCAPE '\\' OR COALESCE(a."staff_role_label", s."role_code", '') ILIKE $${params.length} ESCAPE '\\')`);
    }

    const joins = `
      INNER JOIN "staff" s ON s."id" = a."subject_id" AND s."gym_id" = a."gym_id" AND s."deleted_at" IS NULL
      INNER JOIN "branches" b ON b."id" = a."branch_id" AND b."gym_id" = a."gym_id" AND b."deleted_at" IS NULL`;

    return this.withRunner(async (q) => {
      const cRow = extractReturningRows<{ total: number; present: number; late: number; on_leave: number }>(
        await q(
          `SELECT COUNT(*)::int AS "total",
                  COUNT(*) FILTER (WHERE a."status" = 'PRESENT')::int AS "present",
                  COUNT(*) FILTER (WHERE a."status" = 'LATE')::int AS "late",
                  COUNT(*) FILTER (WHERE a."status" = 'ON_LEAVE')::int AS "on_leave"
           FROM "attendance_records" a WHERE ${baseWhere.join(' AND ')}`,
          baseParams,
        ),
      )[0];
      const counts = {
        total: Number(cRow?.total ?? 0),
        present: Number(cRow?.present ?? 0),
        late: Number(cRow?.late ?? 0),
        onLeave: Number(cRow?.on_leave ?? 0),
      };

      const whereSql = where.join(' AND ');
      const total = Number(extractReturningRows<{ total: number }>(await q(`SELECT COUNT(*)::int AS "total" FROM "attendance_records" a ${joins} WHERE ${whereSql}`, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0, counts };

      const lp = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `
        SELECT a."id", a."subject_id" AS "staff_id", s."full_name" AS "staff_name",
               a."staff_role_label", s."role_code", b."name" AS "branch_name", a."shift_label",
               a."check_in_at", a."check_out_at", a."attendance_date", a."status", a."admin_notes"
        FROM "attendance_records" a ${joins}
        WHERE ${whereSql}
        ORDER BY a."attendance_date" DESC, a."check_in_at" DESC NULLS LAST, a."id" ASC
        LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawStaffAttendanceRow>(await q(sql, lp)), total, counts };
    });
  }

  async findStaffRecordById(gymId: string, recordId: string, manager?: EntityManager): Promise<RawStaffAttendanceRow | null> {
    const sql = `
      SELECT a."id", a."subject_id" AS "staff_id", s."full_name" AS "staff_name",
             a."staff_role_label", s."role_code", b."name" AS "branch_name", a."shift_label",
             a."check_in_at", a."check_out_at", a."attendance_date", a."status", a."admin_notes"
      FROM "attendance_records" a
      INNER JOIN "staff" s ON s."id" = a."subject_id" AND s."gym_id" = a."gym_id" AND s."deleted_at" IS NULL
      INNER JOIN "branches" b ON b."id" = a."branch_id" AND b."gym_id" = a."gym_id" AND b."deleted_at" IS NULL
      WHERE a."gym_id" = $1::uuid AND a."id" = $2::uuid AND a."subject_type" = 'STAFF' AND a."deleted_at" IS NULL LIMIT 1`;
    if (manager) return extractReturningRows<RawStaffAttendanceRow>(await manager.query(sql, [gymId, recordId]))[0] ?? null;
    return this.withRunner(async (q) => extractReturningRows<RawStaffAttendanceRow>(await q(sql, [gymId, recordId]))[0] ?? null);
  }

  async findStaffOptions(gymId: string): Promise<StaffOptionWire[]> {
    const sql = `
      SELECT s."id", s."full_name", s."role_code", b."name" AS "branch_name"
      FROM "staff" s
      INNER JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id" AND b."is_active" = true AND b."deleted_at" IS NULL
      WHERE s."gym_id" = $1::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL
      ORDER BY s."full_name" ASC`;
    return this.withRunner(async (q) =>
      extractReturningRows<{ id: string; full_name: string; role_code: string; branch_name: string }>(await q(sql, [gymId])).map((r) => ({
        id: r.id, name: r.full_name, role: normalizeStaffRole(r.role_code), branchName: r.branch_name, shift: StaffAttendanceShift.MORNING,
      })),
    );
  }

  async findBranchIdByName(manager: EntityManager, gymId: string, branchName: string): Promise<string | null> {
    const rows = extractReturningRows<{ id: string }>(
      await manager.query(
        `SELECT "id" FROM "branches" WHERE "gym_id" = $1::uuid AND LOWER("name") = LOWER($2) AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
        [gymId, branchName],
      ),
    );
    return rows[0]?.id ?? null;
  }

  async findStaffOwnerId(
    manager: EntityManager,
    gymId: string,
    staffId: string | undefined,
    name: string,
    branchId: string,
    requireActive = true,
  ): Promise<string | null> {
    const statusClause = requireActive ? `AND "status" = 'ACTIVE'` : `AND "status" <> 'TERMINATED'`;
    if (staffId) {
      return extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid ${statusClause} AND "deleted_at" IS NULL LIMIT 1`,
          [gymId, staffId],
        ),
      )[0]?.id ?? null;
    }
    return extractReturningRows<{ id: string }>(
      await manager.query(
        `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND LOWER("full_name") = LOWER($3) ${statusClause} AND "deleted_at" IS NULL LIMIT 1`,
        [gymId, branchId, name],
      ),
    )[0]?.id ?? null;
  }
}
