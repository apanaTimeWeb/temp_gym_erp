// RESPONSIBILITY: Parameterized read queries for Superadmin profile overview (Rules 7, 29, 35, 39A).
// FLOW: Orchestrator -> ReadRepository -> MASTER_DB (users LEFT JOIN platform_superadmin_profiles + last login session).

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type { RawSuperadminProfileRow } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';

/** Read repository querying active SUPERADMIN profile via WET parameterized SQL (zero sibling imports). */
@Injectable()
export class SuperadminAccountProfileOverviewReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Loads sanitized profile fields for an active SUPERADMIN userId (never selects hashes or MFA secrets). */
  async findProfileByUserId(userId: string): Promise<RawSuperadminProfileRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT u."id",
              u."full_name",
              u."email",
              u."phone",
              u."mfa_enabled",
              u."created_at",
              p."timezone",
              p."language",
              p."avatar_url",
              (
                SELECT MAX(s."created_at")
                FROM "auth_device_sessions" s
                WHERE s."user_id" = u."id" AND s."deleted_at" IS NULL
              ) AS last_login_at
       FROM "users" u
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = u."id"
        AND m."role" = 'SUPERADMIN'
        AND m."is_active" = true
        AND m."deleted_at" IS NULL
       LEFT JOIN "platform_superadmin_profiles" p
         ON p."user_id" = u."id"
        AND p."deleted_at" IS NULL
       WHERE u."id" = $1
         AND u."is_active" = true
         AND u."deleted_at" IS NULL
       LIMIT 1`,
      [userId],
    )) as RawSuperadminProfileRow[];

    return rows[0] ?? null;
  }
}
