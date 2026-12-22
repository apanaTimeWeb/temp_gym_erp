import { buildSuperadminMigrationsScopeKey } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

import type { SuperadminMigrationsScope } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

/**
 * @description Canonical TanStack Query key registry for Superadmin schema migrations.
 * @invariant Migration list cache identity is module-owned and supports session-scoped cache isolation.
 */
export const SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS = {
  all: ['superadmin_system_ops_migrations', 'system-ops', 'migrations'] as const,
  list: ['superadmin_system_ops_migrations', 'system-ops', 'migrations', 'list'] as const,
  scopedAll: (scope?: SuperadminMigrationsScope | null) =>
    ['superadmin_system_ops_migrations', 'system-ops', 'migrations', buildSuperadminMigrationsScopeKey(scope)] as const,
  scopedList: (scope?: SuperadminMigrationsScope | null) =>
    ['superadmin_system_ops_migrations', 'system-ops', 'migrations', buildSuperadminMigrationsScopeKey(scope), 'list'] as const,
} as const;
