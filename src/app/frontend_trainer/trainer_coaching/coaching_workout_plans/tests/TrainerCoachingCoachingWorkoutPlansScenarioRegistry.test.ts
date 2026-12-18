import { describe, expect, it } from 'vitest';
import { createTrainerCoachingCoachingWorkoutPlansScenarioRegistry } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/mocks/scenarios/trainer_coaching_coaching_workout_plans.scenarios';

describe('coaching_workout_plans MSW scenario registry', () => {
  it('registers every canonical success, empty, error, timeout, and authorization scenario', () => {
    const registry = createTrainerCoachingCoachingWorkoutPlansScenarioRegistry('/scenario-test', { records: [{ id: 'fixture-1' }], total: 1 });
    expect(Object.keys(registry)).toEqual([
      'ACTIVE_RECORDS',
      'EMPTY_DATA',
      'SERVER_500_ERROR',
      'NETWORK_TIMEOUT',
      'UNAUTHORIZED_401',
      'FORBIDDEN_403',
    ]);
  });
});
