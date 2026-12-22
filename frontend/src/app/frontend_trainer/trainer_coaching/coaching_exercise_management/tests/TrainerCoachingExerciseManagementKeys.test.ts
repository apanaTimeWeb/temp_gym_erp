import { describe, expect, it } from 'vitest';
import { TRAINER_WORKOUT_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/TrainerCoachingExerciseManagementQueryKeys';
describe('coaching exercise cache isolation', () => {
 it('scopes exercise datasets with deterministic tenant, branch, and user slots', () => {
  expect(TRAINER_WORKOUT_QUERY_KEYS.exercisesAll()).toEqual([
   'trainer_workout',
   { tenantId: 'no-tenant', branchId: 'all', userId: 'anon' },
   'exercises',
  ]);
 });
});
