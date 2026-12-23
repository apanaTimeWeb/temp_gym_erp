// RESPONSIBILITY: Idempotent RBAC permission-catalog sync helper (Rule 0G-B #7 — zero fake users or tenants).
// FLOW: Explicit CLI / bootstrap invocation -> syncPlatformRbacCatalog(manager) -> MASTER_DB RBAC tables.

import {
  PLATFORM_PERMISSION_CATALOG,
  PLATFORM_ROLE_CATALOG,
} from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-constants/superadmin-team-management.constants';

import type { EntityManager } from 'typeorm';

/** Synchronizes system RBAC role & permission catalog rows idempotently using ON CONFLICT DO NOTHING. */
export async function syncPlatformRbacCatalog(manager: EntityManager): Promise<void> {
  for (const role of PLATFORM_ROLE_CATALOG) {
    await manager.query(
      `INSERT INTO "platform_roles" ("code", "name", "scope", "is_system")
       VALUES ($1, $2, $3, true)
       ON CONFLICT ("code") WHERE "deleted_at" IS NULL DO NOTHING`,
      [role.code, role.name, role.scope],
    );
  }

  for (const perm of PLATFORM_PERMISSION_CATALOG) {
    await manager.query(
      `INSERT INTO "platform_permissions" ("permission_key", "description")
       VALUES ($1, $2)
       ON CONFLICT ("permission_key") WHERE "deleted_at" IS NULL DO NOTHING`,
      [perm.key, perm.description],
    );
  }
}
