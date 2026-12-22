// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Members server state.
// DATA FLOW: Feature filters/resource identity -> deterministic key -> module API cache -> UI.
import type { TrainerMembersQueryParams } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileQueryTypes';
import {
  DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE,
  type TrainerMembersQueryTenantScope,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileQueryScope';

export type TrainerMembersQueryScope = Partial<TrainerMembersQueryTenantScope>;

const normalizeScope = (scope?: TrainerMembersQueryScope): TrainerMembersQueryTenantScope => ({
  tenantId: scope?.tenantId?.trim() || DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE.tenantId,
  branchId: scope?.branchId?.trim() || DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE.branchId,
  userId: scope?.userId?.trim() || DEFAULT_TRAINER_MEMBERS_QUERY_SCOPE.userId,
});

export const TRAINER_MEMBERS_QUERY_KEYS = {
  all: ['trainer_members'] as const,
  lists: () => [...TRAINER_MEMBERS_QUERY_KEYS.all, 'list'] as const,
  list: (params: TrainerMembersQueryParams, scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.lists(), params, normalizeScope(scope)] as const,
  details: () => [...TRAINER_MEMBERS_QUERY_KEYS.all, 'detail'] as const,
  detail: (memberId: string, scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.details(), memberId, normalizeScope(scope)] as const,
  stats: (scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.all, 'stats', normalizeScope(scope)] as const,
  attendance: (memberId: string, scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.all, 'attendance', memberId, normalizeScope(scope)] as const,
  dietPlans: (scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.all, 'diet-plans', normalizeScope(scope)] as const,
  workoutPlans: (scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.all, 'workout-plans', normalizeScope(scope)] as const,
  progress: (memberId: string, scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.all, 'progress', memberId, normalizeScope(scope)] as const,
  broadcastSummary: (scope?: TrainerMembersQueryScope) =>
    [...TRAINER_MEMBERS_QUERY_KEYS.all, 'broadcast-summary', normalizeScope(scope)] as const,
} as const;
