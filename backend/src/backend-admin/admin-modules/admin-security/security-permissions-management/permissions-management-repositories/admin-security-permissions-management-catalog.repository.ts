// RESPONSIBILITY: Read-only MASTER_DB RBAC catalog query repository (Rules 39A, 39B — zero cross-DB joins).
// FLOW: QueryService -> CatalogRepo -> MasterDataSourceProvider -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { PERMISSIONS_MUTABLE_ROLES } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';

import type { RawCatalogRolePermissionRow } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

/** Read-only repository fetching baseline role-permission bindings from MASTER_DB. */
@Injectable()
export class AdminSecurityPermissionsManagementCatalogRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries MASTER_DB role defaults strictly for mutable tenant roles (zero fake fallbacks). */
  async findRolePermissionDefaults(): Promise<RawCatalogRolePermissionRow[]> {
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
        [[...PERMISSIONS_MUTABLE_ROLES]],
      );
      return extractReturningRows<RawCatalogRolePermissionRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
