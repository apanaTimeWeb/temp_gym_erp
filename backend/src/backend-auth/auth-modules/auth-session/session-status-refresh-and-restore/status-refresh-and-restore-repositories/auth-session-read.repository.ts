// RESPONSIBILITY: Parameterized read queries for current user identity and refresh token hashes (Rules 7, 29, 52).
// FLOW: SessionService -> AuthSessionReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  ActiveImpersonationMeta,
  AuthSessionPublicUser,
  StoredRefreshTokenRow,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { UserRole } from '@/core/constants/auth.roles.constants';

interface RawImpersonationMetaRow {
  id: string;
  target_gym_id: string;
  gym_name: string;
  gym_code: string;
}

interface RawUserRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  gym_id: string | null;
}

interface RawRefreshRow {
  id: string;
  session_id: string;
  token_family_id: string;
  expires_at: Date;
  rotated_at: Date | null;
  reused_at: Date | null;
  user_id: string;
  role: UserRole;
  gym_id: string | null;
  branch_id: string | null;
  perm_version: number;
  session_revoked_at: Date | null;
}

interface RawPermissionRow {
  permission_key: string;
}

/** Read repository for /auth/me and refresh-token lookup (zero sibling imports). */
@Injectable()
export class AuthSessionReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Fetches sanitized profile + active primary role + DB-backed permission keys for an authenticated userId (Rule 52: compact JWT, live grant lookup). */
  async findActiveUserProfile(userId: string): Promise<AuthSessionPublicUser | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT u."id", u."full_name", u."email", m."role", m."gym_id"
       FROM "users" u
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = u."id" AND m."is_active" = true AND m."deleted_at" IS NULL
       WHERE u."id" = $1 AND u."is_active" = true AND u."deleted_at" IS NULL
       ORDER BY m."is_primary" DESC, m."created_at" ASC
       LIMIT 1`,
      [userId],
    )) as RawUserRow[];

    const row = rows[0];
    if (!row) {
      return null;
    }

    const permissionRows = (await ds.query(
      `SELECT p."permission_key"
       FROM "platform_roles" r
       INNER JOIN "platform_role_permissions" rp ON rp."role_id" = r."id"
       INNER JOIN "platform_permissions" p
         ON p."id" = rp."permission_id" AND p."deleted_at" IS NULL
       WHERE r."code" = $1 AND r."deleted_at" IS NULL
       ORDER BY p."permission_key" ASC`,
      [row.role],
    )) as RawPermissionRow[];
    const permissions = permissionRows.map((perm) => perm.permission_key);

    return {
      id: row.id,
      name: row.full_name,
      email: row.email,
      role: row.role,
      ...(row.gym_id ? { tenantId: row.gym_id } : {}),
      ...(permissions.length > 0 ? { permissions } : {}),
    };
  }

  /** Fetches active ghost-login gym metadata bound strictly to the verified deviceSessionId (F-007). */
  async findActiveImpersonationMeta(
    ghostSessionId: string,
  ): Promise<ActiveImpersonationMeta | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT s."id", s."target_gym_id", g."gym_name", g."code" AS "gym_code"
       FROM "platform_impersonation_sessions" s
       INNER JOIN "platform_gyms" g ON g."id" = s."target_gym_id"
       WHERE s."ghost_session_id" = $1::uuid
         AND s."ended_at" IS NULL
         AND s."expires_at" > now()
       LIMIT 1`,
      [ghostSessionId],
    )) as RawImpersonationMetaRow[];
    const row = rows[0];
    if (!row) return null;
    return {
      impersonationSessionId: row.id,
      targetGymId: row.target_gym_id,
      gymName: row.gym_name,
      gymCode: row.gym_code,
    };
  }

  /** Looks up refresh token metadata + owning session + role strictly by SHA-256 token hash. */
  async findRefreshTokenByHash(tokenHash: string): Promise<StoredRefreshTokenRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT t."id", t."session_id", t."token_family_id", t."expires_at",
              t."rotated_at", t."reused_at", s."user_id", s."revoked_at" AS session_revoked_at,
              COALESCE(s."active_role", m."role"::text) AS "role",
              COALESCE(s."active_gym_id", m."gym_id") AS "gym_id",
              CASE WHEN s."active_gym_id" IS NOT NULL THEN s."active_branch_id" ELSE m."branch_id" END AS "branch_id",
              m."perm_version"
       FROM "auth_refresh_tokens" t
       INNER JOIN "auth_device_sessions" s ON s."id" = t."session_id" AND s."deleted_at" IS NULL
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = s."user_id" AND m."is_active" = true AND m."deleted_at" IS NULL
         AND (s."active_gym_id" IS NULL OR m."gym_id" = s."active_gym_id")
       LEFT JOIN "platform_gyms" g
         ON g."id" = COALESCE(s."active_gym_id", m."gym_id")
       WHERE t."token_hash" = $1
         AND (COALESCE(s."active_gym_id", m."gym_id") IS NULL OR (g."deleted_at" IS NULL AND g."access_status" = 'ACTIVE'))
       ORDER BY m."is_primary" DESC, m."created_at" ASC
       LIMIT 1`,
      [tokenHash],
    )) as RawRefreshRow[];

    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      sessionId: row.session_id,
      tokenFamilyId: row.token_family_id,
      expiresAt: new Date(row.expires_at),
      rotatedAt: row.rotated_at ? new Date(row.rotated_at) : null,
      reusedAt: row.reused_at ? new Date(row.reused_at) : null,
      userId: row.user_id,
      role: row.role,
      gymId: row.gym_id,
      branchId: row.branch_id,
      permVersion: row.perm_version,
      sessionRevokedAt: row.session_revoked_at ? new Date(row.session_revoked_at) : null,
    };
  }

  /** Verifies that a tenant gym exists, is not soft-deleted, and has active access & subscription status (BUG-0286). */
  async isTenantGymActive(gymId: string): Promise<boolean> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT 1 FROM "platform_gyms"
       WHERE "id" = $1::uuid
         AND "deleted_at" IS NULL
         AND "access_status" = 'ACTIVE'
         AND "subscription_state" IN ('ACTIVE', 'TRIAL')
       LIMIT 1`,
      [gymId],
    )) as unknown[];
    return Array.isArray(rows) && rows.length > 0;
  }
}
