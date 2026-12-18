// RESPONSIBILITY: Canonical query-key factory for Trainer Workout Plans server-state caches.
import type { TrainerWorkoutBrowseQueryParams } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansQueryTypes';

export interface TrainerWorkoutQueryTenantScope {
  tenantId?: string;
  userId?: string;
}

const WORKOUT_SCOPE = 'trainer_workout' as const;

const scopedPrefix = (scope?: TrainerWorkoutQueryTenantScope) =>
  scope?.tenantId || scope?.userId
    ? ([WORKOUT_SCOPE, { tenantId: scope.tenantId ?? '', userId: scope.userId ?? '' }] as const)
    : ([WORKOUT_SCOPE] as const);

export const TRAINER_WORKOUT_QUERY_KEYS = {
  all: (scope?: TrainerWorkoutQueryTenantScope) => [...scopedPrefix(scope)] as const,
  plansAll: (scope?: TrainerWorkoutQueryTenantScope) => [...scopedPrefix(scope), 'plans'] as const,
  plans: (params: TrainerWorkoutBrowseQueryParams, scope?: TrainerWorkoutQueryTenantScope) => [...scopedPrefix(scope), 'plans', params] as const,
  exercisesAll: (scope?: TrainerWorkoutQueryTenantScope) => [...scopedPrefix(scope), 'exercises'] as const,
  exercises: (params: TrainerWorkoutBrowseQueryParams, scope?: TrainerWorkoutQueryTenantScope) => [...scopedPrefix(scope), 'exercises', params] as const,
  assignedMembers: (scope?: TrainerWorkoutQueryTenantScope) => [...scopedPrefix(scope), 'assigned-members'] as const,
} as const;
