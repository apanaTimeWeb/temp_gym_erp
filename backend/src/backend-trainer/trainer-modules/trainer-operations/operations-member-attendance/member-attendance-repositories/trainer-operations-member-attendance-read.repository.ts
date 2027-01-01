// RESPONSIBILITY: Scoped read-only SQL queries for MEMBER attendance_records, staff, members, branches, and pt_assignments (Rules 0G, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB parameterized SQL (zero sibling imports).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  MemberAttendanceDbSessionType,
  MemberAttendanceSortDirection,
  MemberAttendanceSortField,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import type {
  RawMemberAttendanceCheckoutRow,
  RawMemberAttendanceMemberRow,
  RawMemberAttendanceRecordRow,
  RawMemberAttendanceStaffRow,
  RawMemberAttendanceStatsRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';

/** Escapes PostgreSQL LIKE/ILIKE metacharacters so user search input is literal (Rule 92). */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

const SORT_ALLOWLIST: Record<MemberAttendanceSortField, string> = {
  name: `COALESCE(m."full_name", '')`,
  type: `ar."subject_type"::text`,
  date: `ar."attendance_date"`,
  checkIn: `ar."check_in_at"`,
  checkOut: `ar."check_out_at"`,
  durationMinutes: `CASE WHEN ar."check_in_at" IS NOT NULL AND ar."check_out_at" IS NOT NULL THEN EXTRACT(EPOCH FROM (ar."check_out_at" - ar."check_in_at")) ELSE -1 END`,
  checkInMethod: `COALESCE(ar."check_in_method"::text, '')`,
};

const MEMBER_SCOPE = `(ar."subject_type" = 'MEMBER'::attend_subject_type_enum AND (ar."trainer_id" = $2::uuid OR EXISTS (SELECT 1 FROM "pt_assignments" pa WHERE pa."gym_id" = ar."gym_id" AND pa."member_id" = ar."subject_id" AND pa."trainer_staff_id" = $2::uuid AND pa."deleted_at" IS NULL)))`;
const MEMBER_JOIN = `LEFT JOIN "members" m ON m."id" = ar."subject_id" AND m."gym_id" = ar."gym_id" AND m."deleted_at" IS NULL`;

export interface MemberAttendancePageInput {
  gymId: string;
  branchId: string | null;
  ownStaffId: string;
  search?: string;
  sessionType: MemberAttendanceDbSessionType | null;
  startDate: string | null;
  endDate: string | null;
  sortBy: MemberAttendanceSortField;
  sortDirection: MemberAttendanceSortDirection;
  page: number;
  limit: number;
}

/** Read-only repository enforcing gym_id, branch_id, PT assignment scope, and deleted_at IS NULL. */
@Injectable()
export class MemberAttendanceReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity and branch timezone for authenticated JWT user. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawMemberAttendanceStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT s."id", s."primary_branch_id", b."timezone" AS "branch_timezone"
       FROM "staff" s
       LEFT JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id" AND b."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid AND s."user_id" = $2::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawMemberAttendanceStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists paginated MEMBER attendance rows scoped strictly to PT-assigned members. */
  async findMemberAttendancePage(input: MemberAttendancePageInput): Promise<{ rows: RawMemberAttendanceRecordRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [input.gymId, input.ownStaffId];
    const filters: string[] = [`ar."gym_id" = $1::uuid`, `ar."deleted_at" IS NULL`, MEMBER_SCOPE];
    if (input.branchId) { params.push(input.branchId); filters.push(`ar."branch_id" = $${params.length}::uuid`); }
    if (input.sessionType) { params.push(input.sessionType); filters.push(`ar."session_type" = $${params.length}::attend_session_type_enum`); }
    if (input.startDate && input.endDate) {
      params.push(input.startDate, input.endDate);
      filters.push(`ar."attendance_date" BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }
    if (input.search) {
      params.push(`%${escapeLikePattern(input.search)}%`);
      filters.push(`m."full_name" ILIKE $${params.length} ESCAPE '\\'`);
    }
    const whereClause = filters.join(' AND ');
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "attendance_records" ar ${MEMBER_JOIN} WHERE ${whereClause}`,
      params,
    )) as Array<{ total: number }>;
    const sortExpr = SORT_ALLOWLIST[input.sortBy];
    const dir = input.sortDirection === 'asc' ? 'ASC' : 'DESC';
    const dataParams = [...params, input.limit, (input.page - 1) * input.limit];
    const rows = (await ds.manager.query(
      `SELECT ar."id", ar."subject_id", ar."attendance_date", ar."status"::text AS "status",
              ar."check_in_at", ar."check_out_at", ar."session_type"::text AS "session_type",
              ar."check_in_method"::text AS "check_in_method", ar."admin_notes",
              m."full_name" AS "member_name", m."phone" AS "member_phone"
       FROM "attendance_records" ar ${MEMBER_JOIN} WHERE ${whereClause}
       ORDER BY ${sortExpr} ${dir} NULLS LAST, ar."created_at" DESC, ar."id" DESC
       LIMIT $${dataParams.length - 1}::int OFFSET $${dataParams.length}::int`,
      dataParams,
    )) as RawMemberAttendanceRecordRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Aggregates trainer-scoped check-in stats (own staff + PT-assigned members) in requested window. */
  async findStats(gymId: string, branchId: string | null, ownStaffId: string, startDate: string | null, endDate: string | null): Promise<RawMemberAttendanceStatsRow | undefined> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, ownStaffId];
    const filters: string[] = [`ar."gym_id" = $1::uuid`, `ar."deleted_at" IS NULL`, `((ar."subject_type" = 'STAFF'::attend_subject_type_enum AND ar."subject_id" = $2::uuid) OR ${MEMBER_SCOPE})`];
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
    )) as RawMemberAttendanceStatsRow[];
    return rows[0];
  }

  /** Lists active PT-assigned members for the mark-attendance modal dropdown. */
  async findAssignedMembersBasic(gymId: string, branchId: string | null, ownStaffId: string): Promise<RawMemberAttendanceMemberRow[]> {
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
    )) as RawMemberAttendanceMemberRow[];
  }

  /** Looks up a member inside gym/branch and verifies PT assignment ownership and global/branch blacklist status. */
  async findMemberForMarking(gymId: string, branchId: string | null, ownStaffId: string, memberId: string): Promise<RawMemberAttendanceMemberRow | null> {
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
    )) as RawMemberAttendanceMemberRow[];
    return rows[0] ?? null;
  }

  /** Looks up a MEMBER attendance record by id with assignment ownership flag for check-out. */
  async findMemberRecordForCheckout(gymId: string, branchId: string | null, ownStaffId: string, recordId: string): Promise<RawMemberAttendanceCheckoutRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const params: unknown[] = [gymId, ownStaffId, recordId];
    const branchClause = branchId ? `AND ar."branch_id" = $4::uuid` : '';
    if (branchId) params.push(branchId);
    const rows = (await ds.manager.query(
      `SELECT ar."id", ar."branch_id", ar."subject_id", ar."attendance_date", ar."check_in_at", ar."check_out_at",
              (ar."trainer_id" = $2::uuid OR EXISTS (SELECT 1 FROM "pt_assignments" pa WHERE pa."gym_id" = ar."gym_id" AND pa."member_id" = ar."subject_id" AND pa."trainer_staff_id" = $2::uuid AND pa."deleted_at" IS NULL)) AS "is_assigned"
       FROM "attendance_records" ar
       WHERE ar."gym_id" = $1::uuid AND ar."id" = $3::uuid AND ar."subject_type" = 'MEMBER'::attend_subject_type_enum AND ar."deleted_at" IS NULL ${branchClause} LIMIT 1`,
      params,
    )) as RawMemberAttendanceCheckoutRow[];
    return rows[0] ?? null;
  }
}
