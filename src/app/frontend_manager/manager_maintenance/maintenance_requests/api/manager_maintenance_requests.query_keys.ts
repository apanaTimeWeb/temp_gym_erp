// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager maintenance module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface MaintenanceQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

const DEFAULT_MAINTENANCE_SCOPE: MaintenanceQueryTenantScope = { tenantId: null, userId: null };

export const MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS = {
  all: ['manager_maintenance'] as const,
  scopedAll: (scope: MaintenanceQueryTenantScope = DEFAULT_MAINTENANCE_SCOPE) =>
    [...MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const,
  lists: (scope: MaintenanceQueryTenantScope = DEFAULT_MAINTENANCE_SCOPE) =>
    [...MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  details: (id: string, scope: MaintenanceQueryTenantScope = DEFAULT_MAINTENANCE_SCOPE) =>
    [...MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerMaintenanceRequestsQueryKeys = MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS;
