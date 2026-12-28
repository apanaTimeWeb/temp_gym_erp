// RESPONSIBILITY: Deterministic seed builders for exercise-library isolated test harness (Rule 0G-B, Gate 8).
import {
  ExerciseDifficulty,
  ExerciseEntity,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-000000000001';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-000000000002';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-000000000003';
export const HARNESS_EXERCISE_ID = '44444444-4444-4444-8444-000000000004';
export const HARNESS_REQUEST_ID = '55555555-5555-4555-8555-000000000005';

export function buildSeededExerciseEntity(overrides: Partial<ExerciseEntity> = {}): ExerciseEntity {
  const e = new ExerciseEntity();
  e.id = HARNESS_EXERCISE_ID;
  e.gymId = HARNESS_GYM_ID;
  e.branchId = null;
  e.name = 'Barbell Squat';
  e.muscleGroup = 'Quads';
  e.muscleGroups = ['Quads', 'Glutes'];
  e.equipment = 'Barbell';
  e.difficulty = ExerciseDifficulty.INTERMEDIATE;
  e.category = 'Strength';
  e.instructions = 'Keep chest upright.';
  Object.assign(e, overrides);
  return e;
}
