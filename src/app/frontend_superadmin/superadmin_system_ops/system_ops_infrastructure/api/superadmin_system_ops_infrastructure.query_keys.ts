/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for the Superadmin Infrastructure feature.
 * @invariant Query identity preserves node, Redis, tenant, and uptime resources per session scope.
 */
export interface SuperadminInfrastructureScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminInfrastructureScopeKey(
  scope?: SuperadminInfrastructureScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS = {
  all: ['superadmin_system_ops_infrastructure', 'infrastructure'] as const,
  nodesAll: ['superadmin_system_ops_infrastructure', 'infrastructure', 'nodes'] as const,
  nodes: (normalizedParams: Readonly<Record<string, string>>) => ['superadmin_system_ops_infrastructure', 'infrastructure', 'nodes', normalizedParams] as const,
  redis: ['superadmin_system_ops_infrastructure', 'infrastructure', 'redis'] as const,
  tenants: ['superadmin_system_ops_infrastructure', 'infrastructure', 'tenants'] as const,
  uptimeHistory: ['superadmin_system_ops_infrastructure', 'infrastructure', 'uptime-history'] as const,
  scopedAll: (scope?: SuperadminInfrastructureScope | string | null) =>
    ['superadmin_system_ops_infrastructure', 'infrastructure', buildSuperadminInfrastructureScopeKey(scope)] as const,
  scopedNodes: (scope: SuperadminInfrastructureScope | string | null | undefined, normalizedParams: Readonly<Record<string, string>>) =>
    ['superadmin_system_ops_infrastructure', 'infrastructure', buildSuperadminInfrastructureScopeKey(scope), 'nodes', normalizedParams] as const,
  scopedRedis: (scope?: SuperadminInfrastructureScope | string | null) =>
    ['superadmin_system_ops_infrastructure', 'infrastructure', buildSuperadminInfrastructureScopeKey(scope), 'redis'] as const,
  scopedTenants: (scope?: SuperadminInfrastructureScope | string | null) =>
    ['superadmin_system_ops_infrastructure', 'infrastructure', buildSuperadminInfrastructureScopeKey(scope), 'tenants'] as const,
  scopedUptimeHistory: (scope?: SuperadminInfrastructureScope | string | null) =>
    ['superadmin_system_ops_infrastructure', 'infrastructure', buildSuperadminInfrastructureScopeKey(scope), 'uptime-history'] as const,
} as const;
