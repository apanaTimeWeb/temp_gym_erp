import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';
import { describe, expect, it } from 'vitest';

describe('manager_workout API URL contract (Rule 11 strict ownership)', () => {
  it('matches the feature API contract for WORKOUTS_BASE', () => {
    expect(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE).toBe('/api/v1/manager/workouts');
  });

  it('matches the feature API contract for WORKOUT', () => {
    expect(MANAGER_WORKOUT_PLANS_API.WORKOUT('sample-id')).toBe('/api/v1/manager/workouts/sample-id');
  });

  it('does not leak sibling exercise or assignment endpoints inside workout_plan_management', () => {
    expect('ASSIGNMENTS' in MANAGER_WORKOUT_PLANS_API).toBe(false);
    expect('EXERCISES_BASE' in MANAGER_WORKOUT_PLANS_API).toBe(false);
    expect('EXERCISE' in MANAGER_WORKOUT_PLANS_API).toBe(false);
    expect('WORKOUT_EXERCISES' in MANAGER_WORKOUT_PLANS_API).toBe(false);
  });
});
