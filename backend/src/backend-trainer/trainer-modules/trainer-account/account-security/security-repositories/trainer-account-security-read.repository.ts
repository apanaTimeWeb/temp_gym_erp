// RESPONSIBILITY: Parameterized MASTER_DB read queries for trainer security posture and credential lookup (Rules 7, 35, 39A, 56, 92).
// FLOW: QueryService / Orchestrator -> ReadRepository -> MASTER_DB (users, auth_user_tenant_memberships, auth_device_sessions).

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  RawTrainerSecurityCredentialRow,
  RawTrainerSecurityPostureRow,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';

const SQL_FIND_POSTURE = `SELECT u."id", u."email", u."mfa_enabled", u."is_active", u."updated_at",
       (
         SELECT COUNT(*)::int FROM "auth_device_sessions" s
         WHERE s."user_id" = u."id"
           AND s."revoked_at" IS NULL
           AND s."deleted_at" IS NULL
       ) AS "active_session_count"
FROM "users" u
INNER JOIN "auth_user_tenant_memberships" m
  ON m."user_id" = u."id"
 AND m."gym_id" = $2::uuid
 AND ($3::uuid IS NULL OR m."branch_id" = $3::uuid OR m."branch_id" IS NULL)
 AND m."role" = $4::auth_user_role_enum
 AND m."is_active" = true
 AND m."deleted_at" IS NULL
WHERE u."id" = $1::uuid
  AND u."is_active" = true
  AND u."deleted_at" IS NULL
LIMIT 1`;

const SQL_FIND_CREDENTIALS = `SELECT u."id", u."password_hash"
FROM "users" u
INNER JOIN "auth_user_tenant_memberships" m
  ON m."user_id" = u."id"
 AND m."gym_id" = $2::uuid
 AND ($3::uuid IS NULL OR m."branch_id" = $3::uuid OR m."branch_id" IS NULL)
 AND m."role" = $4::auth_user_role_enum
 AND m."is_active" = true
 AND m."deleted_at" IS NULL
WHERE u."id" = $1::uuid
  AND u."is_active" = true
  AND u."deleted_at" IS NULL
LIMIT 1`;

/** Read-only repository scoped strictly to MASTER_DB for active TRAINER memberships. */
@Injectable()
export class TrainerAccountSecurityReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Fetches safe security posture + active session count (excludes password_hash and MFA secrets). */
  async findPostureByUserAndScope(
    userId: string,
    gymId: string,
    branchId: string | null,
  ): Promise<RawTrainerSecurityPostureRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(SQL_FIND_POSTURE, [
      userId,
      gymId,
      branchId,
      UserRole.TRAINER,
    ])) as RawTrainerSecurityPostureRow[];

    return rows[0] ?? null;
  }

  /** Fetches internal password_hash solely for constant-time verification (NEVER serialize). */
  async findCredentialsByUserAndScope(
    userId: string,
    gymId: string,
    branchId: string | null,
  ): Promise<RawTrainerSecurityCredentialRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(SQL_FIND_CREDENTIALS, [
      userId,
      gymId,
      branchId,
      UserRole.TRAINER,
    ])) as RawTrainerSecurityCredentialRow[];

    return rows[0] ?? null;
  }
}
