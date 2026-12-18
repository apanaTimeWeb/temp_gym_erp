// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager grievance module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface GrievanceResolutionQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_GRIEVANCE_RESOLUTION_QUERY_KEYS = {
  all: ['manager_grievance'] as const,
  scopedAll: (scope: GrievanceResolutionQueryTenantScope = {}) =>
    ['manager_grievance', 'scoped', scope.tenantId ?? null, scope.userId ?? null] as const,
  lists: (scope: GrievanceResolutionQueryTenantScope = {}) =>
    [...MANAGER_GRIEVANCE_RESOLUTION_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  list: (params?: Record<string, string>, scope: GrievanceResolutionQueryTenantScope = {}) =>
    [...MANAGER_GRIEVANCE_RESOLUTION_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  detail: (id: string, scope: GrievanceResolutionQueryTenantScope = {}) =>
    [...MANAGER_GRIEVANCE_RESOLUTION_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerGrievanceResolutionQueryKeys = MANAGER_GRIEVANCE_RESOLUTION_QUERY_KEYS;
