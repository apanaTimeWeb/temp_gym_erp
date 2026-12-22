// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager pt_assignments module.
/**
 * @description Provides stable, module-namespaced query-key factories scoped by tenant, branch, and user so cache entries cannot collide across sessions or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Defaults missing branchId to 'all', missing tenantId/userId to 'anon', and includes resource parameters for list queries.
 */
export interface PtQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: PtQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_PT_ASSIGNMENTS_QUERY_KEYS.all;
  return [
    ...MANAGER_PT_ASSIGNMENTS_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

/**
 * @description Checks whether two PT query scopes represent the exact same tenant, branch, and user boundary.
 */
export function isSamePtScope(a?: PtQueryTenantScope | null, b?: PtQueryTenantScope | null): boolean {
  if (!a || !b) return false;
  return (
    (a.tenantId ?? 'anon') === (b.tenantId ?? 'anon')
    && (a.branchId ?? 'all') === (b.branchId ?? 'all')
    && (a.userId ?? 'anon') === (b.userId ?? 'anon')
  );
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
