import { describe, expect, it } from 'vitest';

import { ManagerLibraryDietPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.query_keys';

describe('manager_library query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerLibraryDietPlansQueryKeys.all).toEqual(['manager_library']);
  });

  it('isolates diet plan and exercise cache keys by tenant and user scope', () => {
    const scopeA = { tenantId: 'gym-a', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', userId: 'mgr-2' };

    expect(ManagerLibraryDietPlansQueryKeys.scopedAll(scopeA)).toEqual(['manager_library', 'gym-a', 'mgr-1']);
    expect(ManagerLibraryDietPlansQueryKeys.dietPlans({ page: '1' }, scopeA)).not.toEqual(
      ManagerLibraryDietPlansQueryKeys.dietPlans({ page: '1' }, scopeB),
    );
    expect(ManagerLibraryDietPlansQueryKeys.exercises({ page: '1' }, scopeA)).not.toEqual(
      ManagerLibraryDietPlansQueryKeys.exercises({ page: '1' }, scopeB),
    );
  });
});
