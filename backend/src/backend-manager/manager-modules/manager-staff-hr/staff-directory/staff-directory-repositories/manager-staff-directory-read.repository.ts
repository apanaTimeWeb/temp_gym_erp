// RESPONSIBILITY: Branch-scoped read SQL queries for staff directory, profile, and attendance history (Rules 7, 21, 53, 71).
// FLOW: QueryService/Orchestrator -> ReadRepository -> TENANT_DB (never selects raw encrypted KYC blobs).

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { STAFF_DIR_LIMITS } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';
import { escapeLikePattern } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-domain/manager-staff-directory.domain';

import type {
  StaffAttendanceRawRow,
  StaffRawRow,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { EntityManager } from 'typeorm';

const SAFE_STAFF_SELECT = `
  s."id", s."full_name", s."email", s."phone", s."role_code", s."salary_minor",
  b."name" AS "branch_name", s."gender", s."address", s."department", s."bank_name", s."ifsc_code",
  s."emergency_contact_name", s."emergency_contact_phone", s."certifications",
  s."salary_type", s."payment_cycle", s."status", s."joined_date", s."created_at",
  (s."aadhaar_encrypted" IS NOT NULL) AS "has_aadhaar",
  (s."pan_encrypted" IS NOT NULL) AS "has_pan",
  (s."bank_account_encrypted" IS NOT NULL) AS "has_bank_account",
  (s."upi_id_encrypted" IS NOT NULL) AS "has_upi_id",
  COALESCE(p."due_minor", 0)::bigint AS "current_due_minor",
  COALESCE(le."adv_minor", 0)::bigint AS "advance_minor"`;

const SAFE_STAFF_JOINS = `
  LEFT JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
  LEFT JOIN (
    SELECT "staff_id", SUM("pending_minor")::bigint AS "due_minor"
    FROM "payrolls"
    WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
    GROUP BY "staff_id"
  ) p ON p."staff_id" = s."id"
  LEFT JOIN (
    SELECT "staff_id", SUM("amount_minor")::bigint AS "adv_minor"
    FROM "ledger_entries"
    WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "entry_type" = 'ADVANCE_GIVEN' AND "direction" = 'DEBIT'
    GROUP BY "staff_id"
  ) le ON le."staff_id" = s."id"`;

/** Concern-split read repository returning safe staff projections and monthly staff attendance. */
@Injectable()
export class ManagerStaffDirectoryReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches paginated branch staff joined with branch label, currentDue, and advanceSalary. */
  async findStaffList(
    gymId: string,
    branchId: string,
    filters: { search?: string; role?: string; page: number; limit: number },
  ): Promise<{ rows: StaffRawRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, branchId];
    let clauses = '';
    if (filters.role && filters.role.trim().toUpperCase() !== 'ALL') {
      params.push(`%${escapeLikePattern(filters.role.trim())}%`);
      clauses += ` AND s."role_code" ILIKE $${params.length} ESCAPE '\\'`;
    }
    if (filters.search?.trim()) {
      params.push(`%${escapeLikePattern(filters.search.trim())}%`);
      const i = params.length;
      clauses += ` AND (s."full_name" ILIKE $${i} ESCAPE '\\' OR s."email" ILIKE $${i} ESCAPE '\\' OR s."phone" ILIKE $${i} ESCAPE '\\')`;
    }
    const baseWhere = `FROM "staff" s WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."deleted_at" IS NULL${clauses}`;
    const pageParams = [...params, filters.limit, (filters.page - 1) * filters.limit];
    const [countRaw, rowsRaw] = await Promise.all([
      ds.query(`SELECT COUNT(*)::int AS "total" ${baseWhere}`, params),
      ds.query(
        `SELECT ${SAFE_STAFF_SELECT}
         FROM "staff" s ${SAFE_STAFF_JOINS}
         WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."deleted_at" IS NULL${clauses}
         ORDER BY s."created_at" DESC, s."full_name" ASC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      ),
    ]);
    return {
      rows: extractReturningRows<StaffRawRow>(rowsRaw),
      total: Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0),
    };
  }

  /** Fetches one safe staff profile strictly inside caller branch (optional TX EntityManager). */
  async findStaffById(gymId: string, branchId: string, id: string, manager?: EntityManager): Promise<StaffRawRow | null> {
    const exec = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource());
    const raw: unknown = await exec.query(
      `SELECT ${SAFE_STAFF_SELECT}
       FROM "staff" s ${SAFE_STAFF_JOINS}
       WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."id" = $3::uuid AND s."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, branchId, id],
    );
    return extractReturningRows<StaffRawRow>(raw)[0] ?? null;
  }

  /** Reads monthly attendance records for one verified branch staff member. */
  async findStaffAttendanceByMonth(
    gymId: string,
    branchId: string,
    staffId: string,
    month: string,
  ): Promise<{ exists: boolean; rows: StaffAttendanceRawRow[] }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const okRaw: unknown = await ds.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, branchId, staffId],
    );
    if (extractReturningRows<{ id: string }>(okRaw).length === 0) return { exists: false, rows: [] };
    const rowsRaw: unknown = await ds.query(
      `SELECT "attendance_date", "check_in_at", "check_out_at", "status"
       FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid
         AND "subject_type" = 'STAFF' AND "subject_id" = $3::uuid
         AND "deleted_at" IS NULL AND to_char("attendance_date", 'YYYY-MM') = $4
       ORDER BY "attendance_date" ASC
       LIMIT $5::int`,
      [gymId, branchId, staffId, month, STAFF_DIR_LIMITS.MAX_ATTENDANCE_ROWS],
    );
    return { exists: true, rows: extractReturningRows<StaffAttendanceRawRow>(rowsRaw) };
  }
}
