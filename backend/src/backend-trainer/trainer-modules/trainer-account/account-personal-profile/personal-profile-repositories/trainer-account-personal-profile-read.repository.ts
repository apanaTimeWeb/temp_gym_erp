// RESPONSIBILITY: Executes tenant-scoped parameterized read queries against TENANT_DB.staff LEFT JOIN trainer_profiles and MASTER_DB membership checks (Rules 0G, 7, 34, 39A, 56).
// FLOW: QueryService / Orchestrator -> ReadRepository -> TENANT_DB + read-only MASTER_DB -> typed row | null.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TrainerAccountPersonalProfileNotFoundException } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';

import type {
  TrainerMasterIdentityRow,
  TrainerProfileJoinedRow,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';
import type { DataSource, EntityManager } from 'typeorm';

const SELECT_JOINED_PROFILE_SQL = `
  SELECT
    s."id" AS staff_id,
    s."user_id",
    s."gym_id",
    s."branch_id",
    s."primary_branch_id",
    s."full_name",
    s."email",
    s."phone",
    s."role_code",
    s."joined_date",
    s."created_at",
    s."certifications",
    s."bank_name",
    s."bank_account_encrypted",
    s."ifsc_code",
    s."upi_id_encrypted",
    s."emergency_contact_name",
    s."emergency_contact_phone",
    tp."id" AS tp_id,
    tp."specialization",
    tp."bio",
    tp."experience_years",
    tp."profile_photo_url",
    tp."languages_spoken",
    tp."account_holder_name",
    tp."emergency_contact_relation"
  FROM "staff" s
  LEFT JOIN "trainer_profiles" tp
    ON tp."staff_id" = s."id"
   AND tp."gym_id" = s."gym_id"
   AND tp."deleted_at" IS NULL
  WHERE s."user_id" = $1::uuid
    AND s."gym_id" = $2::uuid
    AND (
      $3::uuid IS NULL
      OR s."primary_branch_id" = $3::uuid
      OR s."branch_id" = $3::uuid
      OR EXISTS (
        SELECT 1 FROM "branch_staff" bs
        WHERE bs."staff_id" = s."id"
          AND bs."gym_id" = s."gym_id"
          AND bs."branch_id" = $3::uuid
          AND bs."deleted_at" IS NULL
      )
    )
    AND s."status" = 'ACTIVE'
    AND s."deleted_at" IS NULL
  LIMIT 1
`;

/** Concern-split read repository for trainer personal profile (TENANT_DB scope + read-only MASTER_DB verify). */
@Injectable()
export class TrainerAccountPersonalProfileReadRepository {
  /**
   * Fetches the authenticated trainer's joined staff + trainer_profiles row scoped strictly by JWT tenant.
   *
   * @param executor - Active TENANT_DB DataSource or transactional EntityManager.
   * @param userId - Authenticated MASTER_DB user UUID from JWT.
   * @param gymId - Authenticated tenant gym UUID from JWT.
   * @param branchId - Optional branch UUID from JWT.
   * @returns Joined profile row or null when absent.
   */
  async findByUserId(
    executor: DataSource | EntityManager,
    userId: string,
    gymId: string,
    branchId: string | null,
  ): Promise<TrainerProfileJoinedRow | null> {
    const rows = (await executor.query(SELECT_JOINED_PROFILE_SQL, [
      userId,
      gymId,
      branchId,
    ])) as TrainerProfileJoinedRow[];
    return rows[0] ?? null;
  }

  /**
   * Fetches the authenticated trainer's joined row or fails fast with 404 (Rule 56).
   *
   * @throws TrainerAccountPersonalProfileNotFoundException when no active trainer staff row exists.
   */
  async findByUserIdOrThrow(
    executor: DataSource | EntityManager,
    userId: string,
    gymId: string,
    branchId: string | null,
  ): Promise<TrainerProfileJoinedRow> {
    const row = await this.findByUserId(executor, userId, gymId, branchId);
    if (!row) {
      throw new TrainerAccountPersonalProfileNotFoundException();
    }
    return row;
  }

  /**
   * Verifies active TRAINER membership read-only against MASTER_DB (Rule 39A — zero cross-DB joins/FKs).
   *
   * @param masterDataSource - Singleton MASTER_DB DataSource.
   * @returns Master user row when active TRAINER membership matches tenant scope, else null.
   */
  async findActiveMasterIdentity(
    masterDataSource: DataSource,
    userId: string,
    gymId: string,
    branchId: string | null,
  ): Promise<TrainerMasterIdentityRow | null> {
    const rows = (await masterDataSource.query(
      `SELECT u."id", u."email", u."full_name", u."phone"
       FROM "users" u
       WHERE u."id" = $1::uuid
         AND u."is_active" = true
         AND u."deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "auth_user_tenant_memberships" m
           WHERE m."user_id" = u."id"
             AND m."gym_id" = $2::uuid
             AND (m."branch_id" = $3::uuid OR m."branch_id" IS NULL OR $3::uuid IS NULL)
             AND m."role" = $4::auth_user_role_enum
             AND m."is_active" = true
             AND m."deleted_at" IS NULL
         )
       LIMIT 1`,
      [userId, gymId, branchId, UserRole.TRAINER],
    )) as TrainerMasterIdentityRow[];
    return rows[0] ?? null;
  }
}
