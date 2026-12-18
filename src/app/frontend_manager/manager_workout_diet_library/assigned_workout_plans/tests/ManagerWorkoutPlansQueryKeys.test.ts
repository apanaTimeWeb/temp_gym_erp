import { describe, expect, it } from 'vitest';

import { ManagerWorkoutPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.query_keys';

describe('manager_workout query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerWorkoutPlansQueryKeys.all).toEqual(['manager_workout']);
  });

  it('isolates assigned workout plan cache keys by tenant and user scope', () => {
    const scopeA = { tenantId: 'gym-a', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', userId: 'mgr-2' };

    expect(ManagerWorkoutPlansQueryKeys.scopedAll(scopeA)).toEqual(['manager_workout', 'gym-a', 'mgr-1']);
    expect(ManagerWorkoutPlansQueryKeys.assignments(scopeA)).not.toEqual(
      ManagerWorkoutPlansQueryKeys.assignments(scopeB),
    );
    expect(ManagerWorkoutPlansQueryKeys.plans({ page: 1 }, scopeA)).not.toEqual(
      ManagerWorkoutPlansQueryKeys.plans({ page: 1 }, scopeB),
    );
  });
});
