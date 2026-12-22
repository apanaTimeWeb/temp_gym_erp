import { describe, expect, it } from 'vitest';

import {
  isSameAssignedPlansScope,
  ManagerWorkoutPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.query_keys';

describe('manager_workout query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerWorkoutPlansQueryKeys.all).toEqual(['manager_workout']);
  });

  it('isolates assigned workout plan cache keys by tenant, branch (defaulting to all), and user scope', () => {
    const scopeA = { tenantId: 'gym-a', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', userId: 'mgr-2' };

    expect(ManagerWorkoutPlansQueryKeys.scopedAll(scopeA)).toEqual(['manager_workout', 'gym-a', 'all', 'mgr-1']);
    expect(ManagerWorkoutPlansQueryKeys.scopedAll({ tenantId: 'gym-a', branchId: 'b2', userId: 'mgr-1' })).toEqual(['manager_workout', 'gym-a', 'b2', 'mgr-1']);
    expect(ManagerWorkoutPlansQueryKeys.assignments(scopeA)).not.toEqual(
      ManagerWorkoutPlansQueryKeys.assignments(scopeB),
    );
    expect(ManagerWorkoutPlansQueryKeys.plans({ page: 1 }, scopeA)).not.toEqual(
      ManagerWorkoutPlansQueryKeys.plans({ page: 1 }, scopeB),
    );
  });

  it('compares tenant/branch/user scopes accurately via isSameAssignedPlansScope', () => {
    expect(isSameAssignedPlansScope({ tenantId: 'gym-a', branchId: null, userId: 'mgr-1' }, { tenantId: 'gym-a', branchId: 'all', userId: 'mgr-1' })).toBe(true);
    expect(isSameAssignedPlansScope({ tenantId: 'gym-a', branchId: 'b1', userId: 'mgr-1' }, { tenantId: 'gym-a', branchId: 'b2', userId: 'mgr-1' })).toBe(false);
    expect(isSameAssignedPlansScope(null, { tenantId: 'gym-a', userId: 'mgr-1' })).toBe(false);
  });
});
