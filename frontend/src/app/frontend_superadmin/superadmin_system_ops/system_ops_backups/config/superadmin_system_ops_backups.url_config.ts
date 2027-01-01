/** Feature-owned navigation and frozen wire endpoints. Only these two contracts are exported. */
export const SUPERADMIN_SYSTEM_OPS_BACKUPS_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_system_ops/system_ops_backups',
  CANONICAL_LEAF: '/frontend_superadmin/superadmin_system_ops/system_ops_backups',
} as const;

export const SUPERADMIN_SYSTEM_OPS_BACKUPS_API = {
  BASE: '/api/v1/superadmin/system-ops/backups',
  SCHEDULE: '/api/v1/superadmin/system-ops/backups/schedule',
  TRIGGER: '/api/v1/superadmin/system-ops/backups/trigger',
  DOWNLOAD: (id: string) => `/api/v1/superadmin/system-ops/backups/${encodeURIComponent(id)}/download`,
  RESTORE: (id: string) => `/api/v1/superadmin/system-ops/backups/${encodeURIComponent(id)}/restore`,
  SUPERADMIN_SYSTEM_OPS_BACKUPS_HEALTH: {
    BACKEND_API: {
      BASE: '/api/v1/superadmin/system-ops/backups/health',
    },
  },
} as const;
