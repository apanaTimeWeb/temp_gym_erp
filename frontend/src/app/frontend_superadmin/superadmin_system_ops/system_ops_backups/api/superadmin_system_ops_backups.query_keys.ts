import { buildSuperadminBackupsScopeKey } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/utils/SuperadminSystemOpsBackupsFormApiErrors';

import type { SuperadminBackupsScope } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/utils/SuperadminSystemOpsBackupsFormApiErrors';

/**
 * @description Canonical TanStack Query key registry for the Superadmin Backups feature.
 * @invariant Query identity preserves backup list/health/schedule identities and supports session-scoped cache isolation.
 */
export const SUPERADMIN_BACKUPS_QUERY_KEYS = {
  all: ['superadmin_system_ops_backups', 'backups'] as const,
  list: (params: Readonly<Record<string, string>>) => ['superadmin_system_ops_backups', 'backups', params] as const,
  health: ['superadmin_system_ops_backups', 'backups_health'] as const,
  schedule: ['superadmin_system_ops_backups', 'backups', 'schedule'] as const,
  scopedAll: (scope?: SuperadminBackupsScope | null) => ['superadmin_system_ops_backups', 'backups', buildSuperadminBackupsScopeKey(scope)] as const,
  scopedList: (scope: SuperadminBackupsScope | null | undefined, params: Readonly<Record<string, string>>) =>
    ['superadmin_system_ops_backups', 'backups', buildSuperadminBackupsScopeKey(scope), params] as const,
  scopedSchedule: (scope?: SuperadminBackupsScope | null) =>
    ['superadmin_system_ops_backups', 'backups', buildSuperadminBackupsScopeKey(scope), 'schedule'] as const,
} as const;
