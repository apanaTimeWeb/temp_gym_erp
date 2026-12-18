import { describe, expect, it } from 'vitest';

import { ManagerWorkoutPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/api/manager_workout_diet_library_exercise_library.query_keys';

describe('manager_workout query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerWorkoutPlansQueryKeys.all).toEqual(['manager_workout']);
  });

  it('isolates exercise library cache keys by tenant and user scope', () => {
    const scopeA = { tenantId: 'gym-a', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', userId: 'mgr-2' };

    expect(ManagerWorkoutPlansQueryKeys.scopedAll(scopeA)).toEqual(['manager_workout', 'gym-a', 'mgr-1']);
    expect(ManagerWorkoutPlansQueryKeys.exercises({ search: '', page: '1' }, scopeA)).not.toEqual(
      ManagerWorkoutPlansQueryKeys.exercises({ search: '', page: '1' }, scopeB),
    );
  });
});
