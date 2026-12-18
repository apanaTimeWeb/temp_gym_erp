// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager pt module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface PtQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: PtQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_PT_ASSIGNMENTS_QUERY_KEYS.all;
  return [...MANAGER_PT_ASSIGNMENTS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_PT_ASSIGNMENTS_QUERY_KEYS = {
  all: ['manager_pt'] as const,
  scopedAll: (scope?: PtQueryTenantScope) => scopedPrefix(scope),
  kpis: (scope?: PtQueryTenantScope) => [...scopedPrefix(scope), 'kpis'] as const,
  workload: (scope?: PtQueryTenantScope) => [...scopedPrefix(scope), 'workload'] as const,
  packages: (scope?: PtQueryTenantScope) => [...scopedPrefix(scope), 'packages'] as const,
  assignments: <T extends object>(params?: T, scope?: PtQueryTenantScope) => [...scopedPrefix(scope), 'assignments', params] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerPtAssignmentsQueryKeys = MANAGER_PT_ASSIGNMENTS_QUERY_KEYS;
