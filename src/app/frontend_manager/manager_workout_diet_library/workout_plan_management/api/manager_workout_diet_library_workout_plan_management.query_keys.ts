// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager workout module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface WorkoutPlanQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: WorkoutPlanQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_WORKOUT_PLANS_QUERY_KEYS.all;
  return [...MANAGER_WORKOUT_PLANS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_WORKOUT_PLANS_QUERY_KEYS = {
  all: ['manager_workout'] as const,
  scopedAll: (scope?: WorkoutPlanQueryTenantScope) => scopedPrefix(scope),
  plans: <T extends object>(params: T, scope?: WorkoutPlanQueryTenantScope) => [...scopedPrefix(scope), 'plans', params] as const,
  detail: (id: string, scope?: WorkoutPlanQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerWorkoutPlansQueryKeys = MANAGER_WORKOUT_PLANS_QUERY_KEYS;
