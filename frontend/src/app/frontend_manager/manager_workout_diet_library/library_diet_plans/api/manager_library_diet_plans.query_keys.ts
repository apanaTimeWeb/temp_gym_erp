// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager library module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface LibraryDietPlansQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: LibraryDietPlansQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_LIBRARY_DIET_PLANS_QUERY_KEYS.all;
  return [
    ...MANAGER_LIBRARY_DIET_PLANS_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

/** Ensures placeholder data is never reused across tenant, branch, or user boundaries. */
export function isSameLibraryDietPlansScope(
  queryKey: readonly unknown[] | undefined,
  scope: LibraryDietPlansQueryTenantScope,
): boolean {
  if (!Array.isArray(queryKey) || queryKey.length < 4) return false;
  const expected = scopedPrefix(scope);
  return (
    queryKey[0] === expected[0] &&
    queryKey[1] === expected[1] &&
    queryKey[2] === expected[2] &&
    queryKey[3] === expected[3]
  );
}

export const MANAGER_LIBRARY_DIET_PLANS_QUERY_KEYS = {
  all: ['manager_library'] as const,
  scopedAll: (scope?: LibraryDietPlansQueryTenantScope) => scopedPrefix(scope),
  dietPlans: <T extends object>(params: T, scope?: LibraryDietPlansQueryTenantScope) => [...scopedPrefix(scope), 'diet-plans', params] as const,
  exercises: <T extends object>(params: T, scope?: LibraryDietPlansQueryTenantScope) => [...scopedPrefix(scope), 'exercises', params] as const,
  dietPlanDetail: (id: string, scope?: LibraryDietPlansQueryTenantScope) => [...scopedPrefix(scope), 'diet-plan-detail', id] as const,
  exerciseDetail: (id: string, scope?: LibraryDietPlansQueryTenantScope) => [...scopedPrefix(scope), 'exercise-detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerLibraryDietPlansQueryKeys = MANAGER_LIBRARY_DIET_PLANS_QUERY_KEYS;
