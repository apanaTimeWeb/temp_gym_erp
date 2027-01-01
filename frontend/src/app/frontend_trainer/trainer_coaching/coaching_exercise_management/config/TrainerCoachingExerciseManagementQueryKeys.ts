// RESPONSIBILITY: Canonical tenant/branch/user-scoped TanStack Query key registry for Exercise Management.
import type {
  TrainerExerciseQueryTenantScope,
  TrainerWorkoutBrowseQueryParams,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementQueryTypes';

const DEFAULT_SCOPE: TrainerExerciseQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

const scopedPrefix = (scope?: TrainerExerciseQueryTenantScope) =>
  ['trainer_workout', scope ?? DEFAULT_SCOPE] as const;

export const TRAINER_WORKOUT_QUERY_KEYS = {
  all: ['trainer_workout'] as const,
  exercisesAll: (scope?: TrainerExerciseQueryTenantScope) =>
    [...scopedPrefix(scope), 'exercises'] as const,
  exercises: (params: TrainerWorkoutBrowseQueryParams, scope?: TrainerExerciseQueryTenantScope) =>
    [...TRAINER_WORKOUT_QUERY_KEYS.exercisesAll(scope), params] as const,
} as const;
