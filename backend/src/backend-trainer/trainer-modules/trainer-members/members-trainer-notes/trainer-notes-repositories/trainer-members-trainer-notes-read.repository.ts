// RESPONSIBILITY: Parameterized read-only SQL queries for trainer notes member selector and timeline reads (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB (staff, members, pt_assignments, trainer_notes).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawNotesMemberOptionRow,
  RawNotesStaffRow,
  RawTrainerNoteItemRow,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';

/** Read-only repository scoping selector and notes strictly to trainer-assigned members. */
@Injectable()
export class TrainerNotesReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Resolves active TENANT_DB.staff id linked to authenticated JWT user_id. */
  async findTrainerStaffId(gymId: string, userId: string): Promise<string | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT "id" FROM "staff"
       WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, userId],
    )) as RawNotesStaffRow[];
    return rows[0]?.id ?? null;
  }

  /** Lists active assigned members for the trainer notes selector dropdown. */
  async findAssignedMemberOptions(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
  ): Promise<RawNotesMemberOptionRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT m."id", m."full_name", m."status"::text AS "status"
       FROM "members" m
       WHERE m."gym_id" = $1::uuid
         AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "pt_assignments" pa
           WHERE pa."member_id" = m."id"
             AND pa."gym_id" = $1::uuid
             AND pa."trainer_staff_id" = $3::uuid
             AND pa."deleted_at" IS NULL
         )
       ORDER BY m."full_name" ASC`,
      [gymId, branchId, trainerStaffId],
    )) as RawNotesMemberOptionRow[];
  }

  /** Verifies target member is assigned to trainer and returns basic identity. */
  async findAssignedMemberBasic(
    gymId: string,
    branchId: string | null,
    trainerStaffId: string,
    memberId: string,
  ): Promise<{ id: string; full_name: string } | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await ds.manager.query(
      `SELECT m."id", m."full_name"
       FROM "members" m
       WHERE m."id" = $4::uuid
         AND m."gym_id" = $1::uuid
         AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid)
         AND m."deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "pt_assignments" pa
           WHERE pa."member_id" = m."id"
             AND pa."gym_id" = $1::uuid
             AND pa."trainer_staff_id" = $3::uuid
             AND pa."deleted_at" IS NULL
         )
       LIMIT 1`,
      [gymId, branchId, trainerStaffId, memberId],
    )) as Array<{ id: string; full_name: string }>;
    return rows[0] ?? null;
  }

  /** Fetches active trainer notes authored by caller on target member (newest first). */
  async findNotesByMemberAndTrainer(
    gymId: string,
    memberId: string,
    trainerStaffId: string,
  ): Promise<RawTrainerNoteItemRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return (await ds.manager.query(
      `SELECT "id", "note_text", "created_at"
       FROM "trainer_notes"
       WHERE "gym_id" = $1::uuid
         AND "member_id" = $2::uuid
         AND "trainer_staff_id" = $3::uuid
         AND "deleted_at" IS NULL
       ORDER BY "created_at" DESC`,
      [gymId, memberId, trainerStaffId],
    )) as RawTrainerNoteItemRow[];
  }
}
