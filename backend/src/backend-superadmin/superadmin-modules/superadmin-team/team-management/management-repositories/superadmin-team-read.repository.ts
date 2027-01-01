// RESPONSIBILITY: Parameterized read queries for platform team users, RBAC roles, and alert preferences (Rules 7, 39A).
// FLOW: Orchestrator -> SuperadminTeamReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  TeamAlertWireItem,
  TeamRoleWireItem,
  TeamUserWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-types/superadmin-team-management.types';

interface RawTeamUserRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  mfa_enabled: boolean;
  last_login_at: Date | string | null;
}

interface RawRoleRow {
  name: string;
  scope: string;
  perm_count: string;
}

interface RawAlertRow {
  name: string;
  channel: string;
  threshold: string;
  enabled: boolean;
}

function toNullableIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

/** Read repository querying team users (via WET SQL, zero sibling imports), roles, and alert preferences. */
@Injectable()
export class SuperadminTeamReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Loads active platform SUPERADMIN users (with real last session timestamp), RBAC roles, and alert rules. */
  async fetchTeamOverview(): Promise<{
    users: TeamUserWireItem[];
    roles: TeamRoleWireItem[];
    alerts: TeamAlertWireItem[];
  }> {
    const ds = await this.masterDb.getDataSource();

    const rawUsers = (await ds.query(
      `SELECT
         u."id",
         u."full_name",
         u."email",
         m."role",
         u."is_active",
         u."mfa_enabled",
         (
           SELECT MAX(s."created_at")
           FROM "auth_device_sessions" s
           WHERE s."user_id" = u."id" AND s."deleted_at" IS NULL
         ) AS "last_login_at"
       FROM "users" u
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = u."id"
        AND m."deleted_at" IS NULL
        AND m."is_active" = true
        AND m."role" = 'SUPERADMIN'
       WHERE u."deleted_at" IS NULL
       ORDER BY u."created_at" ASC`,
    )) as RawTeamUserRow[];

    const rawRoles = (await ds.query(
      `SELECT r."name", r."scope", COUNT(rp."id")::text AS perm_count
       FROM "platform_roles" r
       LEFT JOIN "platform_role_permissions" rp ON rp."role_id" = r."id"
       WHERE r."deleted_at" IS NULL
       GROUP BY r."id", r."name", r."scope"
       ORDER BY r."name" ASC`,
    )) as RawRoleRow[];

    const rawAlerts = (await ds.query(
      `SELECT "name", "channel", "threshold", "enabled"
       FROM "platform_team_alert_preferences"
       WHERE "deleted_at" IS NULL
       ORDER BY "name" ASC`,
    )) as RawAlertRow[];

    return {
      users: rawUsers.map((row) => ({
        id: row.id,
        name: row.full_name,
        email: row.email,
        role: row.role,
        status: row.is_active ? 'ACTIVE' : 'DISABLED',
        mfa: row.mfa_enabled ? 'Enabled' : null,
        lastLogin: toNullableIso(row.last_login_at),
      })),
      roles: rawRoles.map((row) => ({
        name: row.name,
        scope: row.scope,
        permissions: Number(row.perm_count),
      })),
      alerts: rawAlerts.map((row) => ({
        name: row.name,
        channel: row.channel,
        threshold: row.threshold,
        enabled: row.enabled,
      })),
    };
  }
}
