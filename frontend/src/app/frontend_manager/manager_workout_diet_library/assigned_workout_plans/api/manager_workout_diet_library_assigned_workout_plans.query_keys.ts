// RESPONSIBILITY: Owns the canonical TanStack Query key registry for assigned_workout_plans.
export interface WorkoutPlansQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: WorkoutPlansQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_WORKOUT_PLANS_QUERY_KEYS.all;
  return [
    ...MANAGER_WORKOUT_PLANS_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

export function isSameAssignedPlansScope(a?: WorkoutPlansQueryTenantScope | null, b?: WorkoutPlansQueryTenantScope | null): boolean {
  if (!a || !b) return false;
  return (
    (a.tenantId ?? 'anon') === (b.tenantId ?? 'anon')
    && (a.branchId ?? 'all') === (b.branchId ?? 'all')
    && (a.userId ?? 'anon') === (b.userId ?? 'anon')
  );
}

export const MANAGER_WORKOUT_PLANS_QUERY_KEYS = {
  all: ['manager_workout'] as const,
  scopedAll: (scope?: WorkoutPlansQueryTenantScope) => scopedPrefix(scope),
  plans: <T extends object>(params: T, scope?: WorkoutPlansQueryTenantScope) => [...scopedPrefix(scope), 'plans', params] as const,
  exercises: <T extends object>(params: T, scope?: WorkoutPlansQueryTenantScope) => [...scopedPrefix(scope), 'exercises', params] as const,
  assignments: (scope?: WorkoutPlansQueryTenantScope) => [...scopedPrefix(scope), 'assignments'] as const,
  detail: (id: string, scope?: WorkoutPlansQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
  exerciseDetail: (id: string, scope?: WorkoutPlansQueryTenantScope) => [...scopedPrefix(scope), 'exercise-detail', id] as const,
} as const;

export const ManagerWorkoutPlansQueryKeys = MANAGER_WORKOUT_PLANS_QUERY_KEYS;
