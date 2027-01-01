// RESPONSIBILITY: Canonical tenant/branch/user-scoped TanStack Query key registry for Trainer Progress Tracking server state.
import type {
  TrainerProgressQueryTenantScope,
  TrainerProgressTrackingEntriesQueryParams,
} from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingQueryTypes';

const DEFAULT_SCOPE: TrainerProgressQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

const scopedPrefix = (scope?: TrainerProgressQueryTenantScope) =>
  ['trainer_progress_tracking', scope ?? DEFAULT_SCOPE] as const;

export const TRAINER_PROGRESS_TRACKING_QUERY_KEYS = {
  all: ['trainer_progress_tracking'] as const,
  members: (scope?: TrainerProgressQueryTenantScope) =>
    [...scopedPrefix(scope), 'members'] as const,
  entriesAll: (scope?: TrainerProgressQueryTenantScope) =>
    [...scopedPrefix(scope), 'entries'] as const,
  entries: (
    memberId: string,
    params: Omit<TrainerProgressTrackingEntriesQueryParams, 'memberId'>,
    scope?: TrainerProgressQueryTenantScope,
  ) => [...TRAINER_PROGRESS_TRACKING_QUERY_KEYS.entriesAll(scope), memberId, params] as const,
  completeHistory: (memberId: string, scope?: TrainerProgressQueryTenantScope) =>
    [...TRAINER_PROGRESS_TRACKING_QUERY_KEYS.entriesAll(scope), memberId, 'complete-history'] as const,
  summary: (memberId: string, scope?: TrainerProgressQueryTenantScope) =>
    [...scopedPrefix(scope), 'summary', memberId] as const,
} as const;
