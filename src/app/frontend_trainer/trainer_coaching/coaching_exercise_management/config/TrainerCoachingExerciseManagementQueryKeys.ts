// RESPONSIBILITY: Canonical tenant/user-scoped TanStack Query key registry for Exercise Management.
import type { TrainerWorkoutBrowseQueryParams } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementQueryTypes';

export interface TrainerExerciseQueryTenantScope {
  tenantId?: string;
  userId?: string;
}

const scopedPrefix = (scope?: TrainerExerciseQueryTenantScope) =>
  scope ? (['trainer_workout', scope] as const) : (['trainer_workout'] as const);

export const TRAINER_WORKOUT_QUERY_KEYS = {
  all: ['trainer_workout'] as const,
  exercisesAll: (scope?: TrainerExerciseQueryTenantScope) =>
    [...scopedPrefix(scope), 'exercises'] as const,
  exercises: (params: TrainerWorkoutBrowseQueryParams, scope?: TrainerExerciseQueryTenantScope) =>
    [...TRAINER_WORKOUT_QUERY_KEYS.exercisesAll(scope), params] as const,
} as const;
