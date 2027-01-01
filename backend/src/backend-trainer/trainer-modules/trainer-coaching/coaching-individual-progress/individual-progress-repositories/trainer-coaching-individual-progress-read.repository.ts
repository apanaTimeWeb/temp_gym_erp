// RESPONSIBILITY: Scoped read-only SQL queries for TENANT_DB.member_progress_logs, staff, and PT-assigned members (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB (member_progress_logs, members, staff, pt_assignments).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawProgressLogRow,
  RawProgressMemberRow,
  RawProgressStaffRow,
  TrainerProgressSortDirection,
  TrainerProgressSortField,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

const BMI_SQL_EXPR = `(COALESCE(mpl."weight_grams", 0)::numeric / 1000.0) / NULLIF(POWER(COALESCE(NULLIF(mpl."measurements_json"->>'heightCm', '')::numeric, 170) / 100.0, 2), 0)`;

const SORT_COLUMN_ALLOWLIST: Readonly<Record<TrainerProgressSortField, string>> = {
  date: 'mpl."recorded_date"',
  weight: 'COALESCE(mpl."weight_grams", 0)',
  bodyFat: 'COALESCE(mpl."body_fat_bps", 0)',
  bmi: BMI_SQL_EXPR,
};

const LOG_SELECT = `
SELECT mpl."id", mpl."member_id", mpl."trainer_staff_id", mpl."recorded_date",
       mpl."weight_grams", mpl."body_fat_bps", mpl."measurements_json", mpl."medical_notes_encrypted"`;

/** Read-only repository enforcing gym_id, branch_id, pt_assignments ownership, and deleted_at IS NULL. */
@Injectable()
export class TrainerProgressReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawProgressStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "full_name", "primary_branch_id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawProgressStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists active members assigned to this trainer via pt_assignments. */
  async findAssignedMembers(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
  ): Promise<RawProgressMemberRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT DISTINCT m."id", m."full_name" FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
       ORDER BY m."full_name" ASC, m."id" ASC`,
      [gymId, branchId, trainerStaffId],
    )) as RawProgressMemberRow[];
  }

  /** Returns member strictly if assigned to this trainer inside scoped gym/branch. */
  async findAuthorizedMember(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    memberId: string,
  ): Promise<RawProgressMemberRow | null> {
    if (!gymId || !trainerStaffId || !memberId) return null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT m."id", m."full_name" FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."id" = $4::uuid AND m."deleted_at" IS NULL LIMIT 1`,
      [gymId, branchId, trainerStaffId, memberId],
    )) as RawProgressMemberRow[];
    return rows[0] ?? null;
  }

  /** Queries paginated progress entries with allowlisted sorting. */
  async findEntriesForMember(
    gymId: string,
    memberId: string,
    page: number,
    limit: number,
    sortBy: TrainerProgressSortField,
    sortDirection: TrainerProgressSortDirection,
  ): Promise<{ rows: RawProgressLogRow[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "member_progress_logs" mpl
       WHERE mpl."gym_id" = $1::uuid AND mpl."member_id" = $2::uuid AND mpl."deleted_at" IS NULL`,
      [gymId, memberId],
    )) as Array<{ total: number }>;
    const orderCol = SORT_COLUMN_ALLOWLIST[sortBy] ?? 'mpl."recorded_date"';
    const orderDir = sortDirection === 'asc' ? 'ASC' : 'DESC';
    const offset = (page - 1) * limit;
    const rows = (await ds.manager.query(
      `${LOG_SELECT} FROM "member_progress_logs" mpl
       WHERE mpl."gym_id" = $1::uuid AND mpl."member_id" = $2::uuid AND mpl."deleted_at" IS NULL
       ORDER BY ${orderCol} ${orderDir}, mpl."created_at" ${orderDir}, mpl."id" ASC
       LIMIT $3 OFFSET $4`,
      [gymId, memberId, limit, offset],
    )) as RawProgressLogRow[];
    return { rows, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Fetches summary stats: total count, earliest row, and latest row. */
  async findSummaryRows(
    gymId: string,
    memberId: string,
  ): Promise<{ total: number; first: RawProgressLogRow | null; latest: RawProgressLogRow | null }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const countRows = (await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "member_progress_logs" mpl
       WHERE mpl."gym_id" = $1::uuid AND mpl."member_id" = $2::uuid AND mpl."deleted_at" IS NULL`,
      [gymId, memberId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);
    if (total === 0) return { total: 0, first: null, latest: null };
    const firstRows = (await ds.manager.query(
      `${LOG_SELECT} FROM "member_progress_logs" mpl
       WHERE mpl."gym_id" = $1::uuid AND mpl."member_id" = $2::uuid AND mpl."deleted_at" IS NULL
       ORDER BY mpl."recorded_date" ASC, mpl."created_at" ASC LIMIT 1`,
      [gymId, memberId],
    )) as RawProgressLogRow[];
    const latestRows = (await ds.manager.query(
      `${LOG_SELECT} FROM "member_progress_logs" mpl
       WHERE mpl."gym_id" = $1::uuid AND mpl."member_id" = $2::uuid AND mpl."deleted_at" IS NULL
       ORDER BY mpl."recorded_date" DESC, mpl."created_at" DESC LIMIT 1`,
      [gymId, memberId],
    )) as RawProgressLogRow[];
    return { total, first: firstRows[0] ?? null, latest: latestRows[0] ?? null };
  }

  /** Fetches one non-deleted progress log scoped strictly to gym_id and member_id. */
  async findEntryById(gymId: string, memberId: string, entryId: string): Promise<RawProgressLogRow | null> {
    if (!gymId || !memberId || !entryId) return null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `${LOG_SELECT} FROM "member_progress_logs" mpl
       WHERE mpl."gym_id" = $1::uuid AND mpl."member_id" = $2::uuid
         AND mpl."id" = $3::uuid AND mpl."deleted_at" IS NULL LIMIT 1`,
      [gymId, memberId, entryId],
    )) as RawProgressLogRow[];
    return rows[0] ?? null;
  }
}
