import { describe, expect, it } from 'vitest';

import {
  isSameWorkoutPlanScope,
  ManagerWorkoutPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.query_keys';

describe('manager_workout query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerWorkoutPlansQueryKeys.all).toEqual(['manager_workout']);
  });

  it('isolates workout plan cache keys by tenant, branch, and user scope', () => {
    const scopeA = { tenantId: 'gym-a', branchId: null, userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', branchId: 'br-2', userId: 'mgr-2' };

    const keyA = ManagerWorkoutPlansQueryKeys.plans({ page: '1' }, scopeA);
    const keyB = ManagerWorkoutPlansQueryKeys.plans({ page: '1' }, scopeB);

    expect(ManagerWorkoutPlansQueryKeys.scopedAll(scopeA)).toEqual(['manager_workout', 'gym-a', 'all', 'mgr-1']);
    expect(keyA).not.toEqual(keyB);
    expect(isSameWorkoutPlanScope(keyA, scopeA)).toBe(true);
    expect(isSameWorkoutPlanScope(keyA, scopeB)).toBe(false);
    expect(isSameWorkoutPlanScope(undefined, scopeA)).toBe(false);
  });
});
