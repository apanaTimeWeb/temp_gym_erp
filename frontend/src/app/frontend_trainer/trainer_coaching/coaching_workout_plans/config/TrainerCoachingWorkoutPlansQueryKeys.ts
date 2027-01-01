// RESPONSIBILITY: Canonical tenant/branch/user-scoped query-key factory for Trainer Workout Plans server-state caches.
import type {
  TrainerWorkoutBrowseQueryParams,
  TrainerWorkoutQueryTenantScope,
} from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansQueryTypes';

const WORKOUT_SCOPE = 'trainer_workout' as const;

const DEFAULT_SCOPE: TrainerWorkoutQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

const normalizeScope = (scope?: Partial<TrainerWorkoutQueryTenantScope>): TrainerWorkoutQueryTenantScope => ({
  tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
  branchId: scope?.branchId ?? DEFAULT_SCOPE.branchId,
  userId: scope?.userId ?? DEFAULT_SCOPE.userId,
});

const scopedPrefix = (scope?: Partial<TrainerWorkoutQueryTenantScope>) =>
  [WORKOUT_SCOPE, normalizeScope(scope)] as const;

export const TRAINER_WORKOUT_QUERY_KEYS = {
  all: (scope?: Partial<TrainerWorkoutQueryTenantScope>) => [...scopedPrefix(scope)] as const,
  plansAll: (scope?: Partial<TrainerWorkoutQueryTenantScope>) => [...scopedPrefix(scope), 'plans'] as const,
  plans: (params: TrainerWorkoutBrowseQueryParams, scope?: Partial<TrainerWorkoutQueryTenantScope>) => [...scopedPrefix(scope), 'plans', params] as const,
  exercisesAll: (scope?: Partial<TrainerWorkoutQueryTenantScope>) => [...scopedPrefix(scope), 'exercises'] as const,
  exercises: (params: TrainerWorkoutBrowseQueryParams, scope?: Partial<TrainerWorkoutQueryTenantScope>) => [...scopedPrefix(scope), 'exercises', params] as const,
  assignedMembers: (scope?: Partial<TrainerWorkoutQueryTenantScope>) => [...scopedPrefix(scope), 'assigned-members'] as const,
} as const;
