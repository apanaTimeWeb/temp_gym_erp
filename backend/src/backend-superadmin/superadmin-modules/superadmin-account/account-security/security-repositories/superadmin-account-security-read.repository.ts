// RESPONSIBILITY: Parameterized read queries for Superadmin credential verification and 2FA response projection (Rules 7, 29, 35, 39A).
// FLOW: Orchestrator -> ReadRepository -> MASTER_DB (zero sibling imports, strict SUPERADMIN membership predicate).

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  RawSuperadminSecurityProfileRow,
  SuperadminSecurityCredentialRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';

/** Read repository querying active SUPERADMIN credentials internally and sanitized profile rows for 2FA responses. */
@Injectable()
export class SuperadminAccountSecurityReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Fetches internal password_hash and mfa_enabled strictly for active SUPERADMIN verification (NEVER serialize). */
  async findCredentialsByUserId(userId: string): Promise<SuperadminSecurityCredentialRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT u."id", u."password_hash", u."mfa_enabled", u."mfa_secret_encrypted"
       FROM "users" u
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = u."id"
        AND m."role" = 'SUPERADMIN'
        AND m."is_active" = true
        AND m."deleted_at" IS NULL
       WHERE u."id" = $1
         AND u."is_active" = true
         AND u."deleted_at" IS NULL
       LIMIT 1`,
      [userId],
    )) as SuperadminSecurityCredentialRow[];

    return rows[0] ?? null;
  }

  /** Fetches sanitized profile row to return authoritative 2FA status after update (omits password_hash & mfa_secret_encrypted). */
  async findProfileByUserId(userId: string): Promise<RawSuperadminSecurityProfileRow | null> {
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
    )) as RawSuperadminSecurityProfileRow[];

    return rows[0] ?? null;
  }
}
