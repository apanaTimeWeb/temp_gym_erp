import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';
import { describe, expect, it } from 'vitest';

describe('Manager Workout Plan URL contract', () => {
  it('keeps the workout plans API on its documented resource paths', () => {
    expect(MANAGER_WORKOUT_PLANS_API.BASE).toBe('/api/v1/manager/workouts');
    expect(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE).toBe('/api/v1/manager/workouts');
    expect(MANAGER_WORKOUT_PLANS_API.WORKOUT('workout / 1')).toBe('/api/v1/manager/workouts/workout%20%2F%201');
  });

  it('does not advertise unowned stats or sibling resource endpoints', () => {
    expect('STATS' in MANAGER_WORKOUT_PLANS_API).toBe(false);
    expect('ASSIGNMENTS' in MANAGER_WORKOUT_PLANS_API).toBe(false);
    expect('EXERCISES_BASE' in MANAGER_WORKOUT_PLANS_API).toBe(false);
  });
});
