/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for Superadmin Cache Management.
 * @invariant Query identity isolates Redis telemetry and tenant selection per session scope.
 */
export interface SuperadminCacheManagementScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminCacheManagementScopeKey(
  scope?: SuperadminCacheManagementScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS = {
  all: ['superadmin_system_ops_cache_management', 'infrastructure'] as const,
  nodesAll: ['superadmin_system_ops_cache_management', 'infrastructure', 'nodes'] as const,
  nodes: (normalizedParams: Readonly<Record<string, string>>) => ['superadmin_system_ops_cache_management', 'infrastructure', 'nodes', normalizedParams] as const,
  redis: ['superadmin_system_ops_cache_management', 'infrastructure', 'redis'] as const,
  tenants: ['superadmin_system_ops_cache_management', 'infrastructure', 'tenants'] as const,
  uptimeHistory: ['superadmin_system_ops_cache_management', 'infrastructure', 'uptime-history'] as const,
  scopedAll: (scope?: SuperadminCacheManagementScope | string | null) =>
    ['superadmin_system_ops_cache_management', 'infrastructure', buildSuperadminCacheManagementScopeKey(scope)] as const,
  scopedRedis: (scope?: SuperadminCacheManagementScope | string | null) =>
    ['superadmin_system_ops_cache_management', 'infrastructure', buildSuperadminCacheManagementScopeKey(scope), 'redis'] as const,
  scopedTenants: (scope?: SuperadminCacheManagementScope | string | null) =>
    ['superadmin_system_ops_cache_management', 'infrastructure', buildSuperadminCacheManagementScopeKey(scope), 'tenants'] as const,
} as const;
