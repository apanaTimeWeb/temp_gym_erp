// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Members server state.
// DATA FLOW: Feature filters/resource identity -> deterministic key -> module API cache -> UI.
import type { TrainerMembersQueryParams } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileQueryTypes';

export interface TrainerMembersQueryScope {
  tenantId?: string;
  userId?: string;
}

const hasScope = (scope?: TrainerMembersQueryScope): boolean =>
  Boolean(scope && (scope.tenantId || scope.userId));

export const TRAINER_MEMBERS_QUERY_KEYS = {
  all: ['trainer_members'] as const,
  lists: () => [...TRAINER_MEMBERS_QUERY_KEYS.all, 'list'] as const,
  list: (params: TrainerMembersQueryParams, scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.lists(), params, scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.lists(), params] as const),
  details: () => [...TRAINER_MEMBERS_QUERY_KEYS.all, 'detail'] as const,
  detail: (memberId: string, scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.details(), memberId, scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.details(), memberId] as const),
  stats: (scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'stats', scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'stats'] as const),
  attendance: (memberId: string, scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'attendance', memberId, scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'attendance', memberId] as const),
  dietPlans: (scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'diet-plans', scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'diet-plans'] as const),
  workoutPlans: (scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'workout-plans', scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'workout-plans'] as const),
  progress: (memberId: string, scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'progress', memberId, scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'progress', memberId] as const),
  broadcastSummary: (scope?: TrainerMembersQueryScope) =>
    hasScope(scope)
      ? ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'broadcast-summary', scope] as const)
      : ([...TRAINER_MEMBERS_QUERY_KEYS.all, 'broadcast-summary'] as const),
} as const;
