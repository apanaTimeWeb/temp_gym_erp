// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager library module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface LibraryDietPlansQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: LibraryDietPlansQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_LIBRARY_DIET_PLANS_QUERY_KEYS.all;
  return [...MANAGER_LIBRARY_DIET_PLANS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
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
