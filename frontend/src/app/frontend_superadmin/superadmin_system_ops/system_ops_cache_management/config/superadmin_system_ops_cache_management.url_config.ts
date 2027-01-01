/** Feature-owned navigation and frozen wire endpoints. Only these two contracts are exported. */
export const SUPERADMIN_SYSTEM_OPS_CACHE_MANAGEMENT_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_system_ops/system_ops_cache_management',
  LEGACY: '/frontend_superadmin/superadmin_system_ops/system_ops_overview?view=infrastructure',
} as const;

export const SUPERADMIN_SYSTEM_OPS_CACHE_MANAGEMENT_API = {
  BASE: '/api/v1/superadmin/system-ops/infrastructure',
  REDIS_TELEMETRY: '/api/v1/superadmin/system-ops/infrastructure/redis',
  REDIS_FLUSH_GLOBAL: '/api/v1/superadmin/system-ops/infrastructure/redis/flush-global',
  REDIS_FLUSH_TENANT: '/api/v1/superadmin/system-ops/infrastructure/redis/flush-tenant',
  TENANTS: '/api/v1/superadmin/system-ops/infrastructure/tenants',
  UPTIME_HISTORY: '/api/v1/superadmin/system-ops/infrastructure/uptime-history',
  SUPERADMIN_SYSTEM_OPS_CACHE_MANAGEMENT_API_HEALTH: {
    BACKEND_API: {
      BASE: '/api/v1/superadmin/system-ops/infrastructure/api-health',
    },
  },
} as const;
