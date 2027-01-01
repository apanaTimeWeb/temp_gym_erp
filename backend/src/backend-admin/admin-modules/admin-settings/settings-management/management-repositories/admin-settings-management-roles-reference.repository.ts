// RESPONSIBILITY: Read-only MASTER_DB reference queries for role-permission defaults and tenant gym display name (Rules 39A, 39B).
// FLOW: QueryService -> AdminSettingsManagementRolesReferenceRepository -> MasterDataSourceProvider -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SETTINGS_TENANT_ROLE_CODES } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

import type { RawPlatformRolePermissionRow } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

interface RawGymNameRow {
  gym_name: string;
}

/** Read-only repository against MASTER_DB with zero cross-DB joins or physical FKs (Rule 39B). */
@Injectable()
export class AdminSettingsManagementRolesReferenceRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Loads system role-permission defaults for tenant roles from MASTER_DB RBAC catalog. */
  async findTenantRoleDefaults(): Promise<RawPlatformRolePermissionRow[]> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(
        `SELECT
           r."code" AS "role_code",
           p."permission_key" AS "permission_key",
           (rp."id" IS NOT NULL) AS "is_granted"
         FROM "platform_roles" r
         CROSS JOIN "platform_permissions" p
         LEFT JOIN "platform_role_permissions" rp
           ON rp."role_id" = r."id" AND rp."permission_id" = p."id"
         WHERE r."deleted_at" IS NULL
           AND p."deleted_at" IS NULL
           AND UPPER(r."code") = ANY($1::text[])
         ORDER BY r."code" ASC, p."permission_key" ASC`,
        [[...SETTINGS_TENANT_ROLE_CODES]],
      );
      return extractReturningRows<RawPlatformRolePermissionRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches the authenticated tenant's gym display name strictly scoped by gymId. */
  async findGymNameById(gymId: string): Promise<string> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(
        `SELECT "gym_name"
         FROM "platform_gyms"
         WHERE "id" = $1::uuid AND "deleted_at" IS NULL
         LIMIT 1`,
        [gymId],
      );
      return extractReturningRows<RawGymNameRow>(rows)[0]?.gym_name ?? '';
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
