// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager workout module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface ExerciseLibraryQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: ExerciseLibraryQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_WORKOUT_PLANS_QUERY_KEYS.all;
  return [
    ...MANAGER_WORKOUT_PLANS_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

/** Ensures placeholder data is never reused across tenant, branch, or user boundaries. */
export function isSameExerciseLibraryScope(
  queryKey: readonly unknown[] | undefined,
  scope: ExerciseLibraryQueryTenantScope,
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

export const MANAGER_WORKOUT_PLANS_QUERY_KEYS = {
  all: ['manager_workout'] as const,
  scopedAll: (scope?: ExerciseLibraryQueryTenantScope) => scopedPrefix(scope),
  plans: <T extends object>(params: T, scope?: ExerciseLibraryQueryTenantScope) => [...scopedPrefix(scope), 'plans', params] as const,
  exercises: <T extends object>(params: T, scope?: ExerciseLibraryQueryTenantScope) => [...scopedPrefix(scope), 'exercises', params] as const,
  assignments: (scope?: ExerciseLibraryQueryTenantScope) => [...scopedPrefix(scope), 'assignments'] as const,
  detail: (id: string, scope?: ExerciseLibraryQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
  exerciseDetail: (id: string, scope?: ExerciseLibraryQueryTenantScope) => [...scopedPrefix(scope), 'exercise-detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerWorkoutPlansQueryKeys = MANAGER_WORKOUT_PLANS_QUERY_KEYS;
