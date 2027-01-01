// RESPONSIBILITY: Scoped read-only SQL queries for attendance_records, staff, members, branches, and pt_assignments (Rules 0G, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB parameterized SQL (zero sibling imports).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  TrainerAttendanceSortDirection,
  TrainerAttendanceSortField,
  TrainerAttendanceSubjectType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import type {
  RawAttendanceMemberLookupRow,
  RawAttendanceRecordRow,
  RawAttendanceStaffRow,
  RawAttendanceStatsRow,
  RawOpenStaffAttendanceRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';

/** Escapes PostgreSQL LIKE/ILIKE metacharacters so user search input is literal (Rule 92). */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

const SORT_EXPRESSION_ALLOWLIST: Record<TrainerAttendanceSortField, string> = {
  name: `COALESCE(CASE WHEN ar."subject_type" = 'MEMBER' THEN m."full_name" ELSE s."full_name" END, '')`,
  type: `ar."subject_type"::text`,
  date: `ar."attendance_date"`,
  checkIn: `ar."check_in_at"`,
  checkOut: `ar."check_out_at"`,
  durationMinutes: `CASE WHEN ar."check_in_at" IS NOT NULL AND ar."check_out_at" IS NOT NULL THEN EXTRACT(EPOCH FROM (ar."check_out_at" - ar."check_in_at")) ELSE -1 END`,
  checkInMethod: `COALESCE(ar."check_in_method"::text, '')`,
};

const SCOPE_PREDICATE = `((ar."subject_type" = 'STAFF'::attend_subject_type_enum AND ar."subject_id" = $2::uuid) OR (ar."subject_type" = 'MEMBER'::attend_subject_type_enum AND (ar."trainer_id" = $2::uuid OR EXISTS (SELECT 1 FROM "pt_assignments" pa WHERE pa."gym_id" = ar."gym_id" AND pa."member_id" = ar."subject_id" AND pa."trainer_staff_id" = $2::uuid AND pa."deleted_at" IS NULL))))`;
const LIST_JOINS = `LEFT JOIN "members" m ON ar."subject_type" = 'MEMBER'::attend_subject_type_enum AND m."id" = ar."subject_id" AND m."gym_id" = ar."gym_id" AND m."deleted_at" IS NULL LEFT JOIN "staff" s ON ar."subject_type" = 'STAFF'::attend_subject_type_enum AND s."id" = ar."subject_id" AND s."gym_id" = ar."gym_id" AND s."deleted_at" IS NULL`;

export interface AttendanceListQueryInput {
  gymId: string;
  branchId: string | null;
  ownStaffId: string;
  type?: TrainerAttendanceSubjectType;
  search?: string;
  startDate: string | null;
  endDate: string | null;
  sortBy: TrainerAttendanceSortField;
  sortDirection: TrainerAttendanceSortDirection;
  page: number;
  limit: number;
}

/** Read-only repository enforcing gym_id, branch_id, trainer self/assigned scope, and deleted_at IS NULL. */
@Injectable()
export class TrainerAttendanceReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity, status, and branch timezone for authenticated JWT user. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawAttendanceStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT s."id", s."primary_branch_id", s."full_name", s."phone", s."role_code", s."status"::text AS "status", b."timezone" AS "branch_timezone"
       FROM "staff" s
       LEFT JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id" AND b."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid AND s."user_id" = $2::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawAttendanceStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists paginated attendance records with total count inside trainer scope. */
  async findAttendancePage(input: AttendanceListQueryInput): Promise<{ rows: RawAttendanceRecordRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [input.gymId, input.ownStaffId];
    const filters: string[] = [`ar."gym_id" = $1::uuid`, `ar."deleted_at" IS NULL`, SCOPE_PREDICATE];
    if (input.branchId) { params.push(input.branchId); filters.push(`ar."branch_id" = $${params.length}::uuid`); }
    if (input.type) { params.push(input.type); filters.push(`ar."subject_type" = $${params.length}::attend_subject_type_enum`); }
    if (input.startDate && input.endDate) {
      params.push(input.startDate, input.endDate);
      filters.push(`ar."attendance_date" BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }
    if (input.search) {
      params.push(`%${escapeLikePattern(input.search)}%`);
      filters.push(`(m."full_name" ILIKE $${params.length} ESCAPE '\\' OR s."full_name" ILIKE $${params.length} ESCAPE '\\')`);
    }
    const whereClause = filters.join(' AND ');
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "attendance_records" ar ${LIST_JOINS} WHERE ${whereClause}`,
      params,
    )) as Array<{ total: number }>;
    const sortExpr = SORT_EXPRESSION_ALLOWLIST[input.sortBy];
    const dir = input.sortDirection === 'asc' ? 'ASC' : 'DESC';
    const dataParams = [...params, input.limit, (input.page - 1) * input.limit];
    const rows = (await ds.manager.query(
      `SELECT ar."id", ar."subject_type"::text AS "subject_type", ar."subject_id", ar."attendance_date",
              ar."status"::text AS "status", ar."check_in_at", ar."check_out_at",
              ar."check_in_method"::text AS "check_in_method", ar."admin_notes",
              m."full_name" AS "member_name", m."phone" AS "member_phone",
              s."full_name" AS "staff_name", s."phone" AS "staff_phone"
       FROM "attendance_records" ar ${LIST_JOINS} WHERE ${whereClause}
       ORDER BY ${sortExpr} ${dir} NULLS LAST, ar."created_at" DESC, ar."id" DESC
       LIMIT $${dataParams.length - 1}::int OFFSET $${dataParams.length}::int`,
      dataParams,
    )) as RawAttendanceRecordRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Aggregates trainer-scoped check-in counts for the requested civil date window. */
  async findStats(
    gymId: string,
    branchId: string | null,
    ownStaffId: string,
    startDate: string | null,
    endDate: string | null,
  ): Promise<RawAttendanceStatsRow | undefined> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, ownStaffId];
    const filters: string[] = [`ar."gym_id" = $1::uuid`, `ar."deleted_at" IS NULL`, SCOPE_PREDICATE];
    if (branchId) { params.push(branchId); filters.push(`ar."branch_id" = $${params.length}::uuid`); }
    if (startDate && endDate) {
      params.push(startDate, endDate);
      filters.push(`ar."attendance_date" BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }
    const rows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total_check_ins",
              COUNT(*) FILTER (WHERE ar."subject_type" = 'MEMBER'::attend_subject_type_enum)::int AS "member_check_ins",
              COUNT(*) FILTER (WHERE ar."subject_type" = 'STAFF'::attend_subject_type_enum)::int AS "staff_check_ins"
       FROM "attendance_records" ar WHERE ${filters.join(' AND ')}`,
      params,
    )) as RawAttendanceStatsRow[];
    return rows[0];
  }

  /** Lists active PT-assigned members for the manual attendance dropdown. */
  async findAssignedMembersBasic(gymId: string, branchId: string | null, ownStaffId: string): Promise<RawAttendanceMemberLookupRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, ownStaffId];
    const branchClause = branchId ? `AND m."branch_id" = $3::uuid` : '';
    if (branchId) params.push(branchId);
    return (await ds.manager.query(
      `SELECT m."id", m."branch_id", m."full_name", m."phone", TRUE AS "is_assigned" FROM "members" m
       WHERE m."gym_id" = $1::uuid AND m."deleted_at" IS NULL ${branchClause}
         AND EXISTS (SELECT 1 FROM "pt_assignments" pa WHERE pa."gym_id" = m."gym_id" AND pa."member_id" = m."id" AND pa."trainer_staff_id" = $2::uuid AND pa."deleted_at" IS NULL)
       ORDER BY m."full_name" ASC`,
      params,
    )) as RawAttendanceMemberLookupRow[];
  }

  /** Looks up a member in the trainer gym/branch and reports PT assignment & global/branch blacklist status. */
  async findMemberForAttendance(
    gymId: string,
    branchId: string | null,
    ownStaffId: string,
    memberId: string,
  ): Promise<RawAttendanceMemberLookupRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, ownStaffId, memberId];
    const branchClause = branchId ? `AND m."branch_id" = $4::uuid` : '';
    const blacklistBranchExpr = branchId ? `$4::uuid` : `m."branch_id"`;
    const blacklistBranchTextExpr = branchId ? `$4::text` : `m."branch_id"::text`;
    if (branchId) params.push(branchId);
    const rows = (await ds.manager.query(
      `SELECT m."id", m."branch_id", m."full_name", m."phone", m."status"::text AS "status",
              (m."status" = 'BLACKLISTED' OR EXISTS (
                SELECT 1 FROM "member_blacklist_entries" b
                WHERE b."gym_id" = $1::uuid AND b."member_id" = m."id"
                  AND b."is_active" = true AND b."deleted_at" IS NULL
                  AND (b."scope" = 'GLOBAL' OR b."branch_id" = ${blacklistBranchExpr} OR b."assigned_branch_ids" @> jsonb_build_array(${blacklistBranchTextExpr}))
              )) AS "is_blacklisted",
              EXISTS (SELECT 1 FROM "pt_assignments" pa WHERE pa."gym_id" = m."gym_id" AND pa."member_id" = m."id" AND pa."trainer_staff_id" = $2::uuid AND pa."status" = 'ACTIVE' AND pa."remaining_sessions" > 0 AND pa."deleted_at" IS NULL) AS "is_assigned"
       FROM "members" m WHERE m."gym_id" = $1::uuid AND m."id" = $3::uuid AND m."deleted_at" IS NULL ${branchClause} LIMIT 1`,
      params,
    )) as RawAttendanceMemberLookupRow[];
    return rows[0] ?? null;
  }

  /** Returns the latest active staff attendance row for duplicate check-in / check-out diagnostics. */
  async findLatestStaffAttendance(gymId: string, staffId: string, attendanceDate: string): Promise<RawOpenStaffAttendanceRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "branch_id", "attendance_date", "check_in_at", "check_out_at" FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "subject_type" = 'STAFF'::attend_subject_type_enum AND "subject_id" = $2::uuid
         AND "attendance_date" = $3::date AND "deleted_at" IS NULL ORDER BY "created_at" DESC LIMIT 1`,
      [gymId, staffId, attendanceDate],
    )) as RawOpenStaffAttendanceRow[];
    return rows[0] ?? null;
  }

  /** Returns the most recent open (un-checked-out) STAFF row for this trainer across dates. */
  async findOpenStaffAttendance(gymId: string, staffId: string): Promise<RawOpenStaffAttendanceRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "branch_id", "attendance_date", "check_in_at", "check_out_at" FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "subject_type" = 'STAFF'::attend_subject_type_enum AND "subject_id" = $2::uuid
         AND "check_out_at" IS NULL AND "deleted_at" IS NULL ORDER BY "attendance_date" DESC, "check_in_at" DESC NULLS LAST LIMIT 1`,
      [gymId, staffId],
    )) as RawOpenStaffAttendanceRow[];
    return rows[0] ?? null;
  }
}
