import { describe, expect, it } from 'vitest';
import { createTrainerCoachingCoachingDietLibraryAndAssignmentsScenarioRegistry } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/mocks/scenarios/trainer_coaching_coaching_diet_library_and_assignments.scenarios';

describe('coaching_diet_library_and_assignments MSW scenario registry', () => {
  it('registers every canonical success, empty, error, timeout, and authorization scenario', () => {
    const registry = createTrainerCoachingCoachingDietLibraryAndAssignmentsScenarioRegistry('/scenario-test', { records: [{ id: 'fixture-1' }], total: 1 });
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
