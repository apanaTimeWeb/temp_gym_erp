import { describe, expect, it } from 'vitest';

import {
  isSameLibraryDietPlansScope,
  ManagerLibraryDietPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.query_keys';

describe('manager_library query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerLibraryDietPlansQueryKeys.all).toEqual(['manager_library']);
  });

  it('isolates diet plan and exercise cache keys by tenant, branch, and user scope', () => {
    const scopeA = { tenantId: 'gym-a', branchId: null, userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', branchId: 'br-2', userId: 'mgr-2' };

    const dietKeyA = ManagerLibraryDietPlansQueryKeys.dietPlans({ page: '1' }, scopeA);
    const dietKeyB = ManagerLibraryDietPlansQueryKeys.dietPlans({ page: '1' }, scopeB);

    expect(ManagerLibraryDietPlansQueryKeys.scopedAll(scopeA)).toEqual(['manager_library', 'gym-a', 'all', 'mgr-1']);
    expect(dietKeyA).not.toEqual(dietKeyB);
    expect(ManagerLibraryDietPlansQueryKeys.exercises({ page: '1' }, scopeA)).not.toEqual(
      ManagerLibraryDietPlansQueryKeys.exercises({ page: '1' }, scopeB),
    );
    expect(isSameLibraryDietPlansScope(dietKeyA, scopeA)).toBe(true);
    expect(isSameLibraryDietPlansScope(dietKeyA, scopeB)).toBe(false);
    expect(isSameLibraryDietPlansScope(undefined, scopeA)).toBe(false);
  });
});
