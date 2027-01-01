// RESPONSIBILITY: Scoped read-only SQL queries reading TENANT_DB.member_progress_logs WITHOUT selecting medical_notes_encrypted (Rules 0G, 21, 39A, 53).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (staff, members, pt_assignments, member_progress_logs).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawComparisonLogRow,
  RawComparisonMemberRow,
  RawComparisonStaffRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';

/** Read-only repository enforcing gym_id, branch_id, pt_assignments ownership, and zero encrypted-note selection. */
@Injectable()
export class TrainerComparisonReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff identity linked to authenticated JWT user_id. */
  async findTrainerStaffByUserId(gymId: string, userId: string): Promise<RawComparisonStaffRow | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id", "full_name" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawComparisonStaffRow[];
    return rows[0] ?? null;
  }

  /** Lists active members assigned to this trainer. */
  async findAssignedMembers(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
  ): Promise<RawComparisonMemberRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT DISTINCT m."id", m."full_name" FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
       ORDER BY m."full_name" ASC, m."id" ASC`,
      [gymId, branchId, trainerStaffId],
    )) as RawComparisonMemberRow[];
  }

  /** Returns verified authorized member rows strictly assigned to this trainer. */
  async findAuthorizedMembersByIds(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    memberIds: string[],
  ): Promise<RawComparisonMemberRow[]> {
    if (memberIds.length === 0) return [];
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT DISTINCT m."id", m."full_name" FROM "members" m
       INNER JOIN "pt_assignments" pa
         ON pa."member_id" = m."id" AND pa."gym_id" = m."gym_id"
        AND pa."trainer_staff_id" = $3::uuid AND pa."deleted_at" IS NULL
       WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."deleted_at" IS NULL AND m."id" = ANY($4::uuid[])`,
      [gymId, branchId, trainerStaffId, memberIds],
    )) as RawComparisonMemberRow[];
  }

  /** Fetches non-sensitive measurement rows for multiple verified members in a single query (zero N+1). */
  async findLogsForMembers(gymId: string, memberIds: string[]): Promise<RawComparisonLogRow[]> {
    if (memberIds.length === 0) return [];
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "member_id", "recorded_date", "weight_grams", "body_fat_bps", "measurements_json"
       FROM "member_progress_logs"
       WHERE "gym_id" = $1::uuid AND "member_id" = ANY($2::uuid[]) AND "deleted_at" IS NULL
       ORDER BY "member_id" ASC, "recorded_date" ASC, "created_at" ASC`,
      [gymId, memberIds],
    )) as RawComparisonLogRow[];
  }
}
