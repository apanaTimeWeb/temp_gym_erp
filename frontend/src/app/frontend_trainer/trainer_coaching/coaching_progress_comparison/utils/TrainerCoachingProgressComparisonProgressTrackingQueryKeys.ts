// RESPONSIBILITY: Canonical tenant/branch/user-scoped TanStack Query key registry for Progress Comparison server state.
import type {
  TrainerProgressQueryTenantScope,
  TrainerProgressTrackingEntriesQueryParams,
} from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingQueryTypes';

const DEFAULT_SCOPE: TrainerProgressQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

const normalizeScope = (scope?: Partial<TrainerProgressQueryTenantScope>): TrainerProgressQueryTenantScope => ({
  tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
  branchId: scope?.branchId ?? DEFAULT_SCOPE.branchId,
  userId: scope?.userId ?? DEFAULT_SCOPE.userId,
});

const scopedPrefix = (scope?: Partial<TrainerProgressQueryTenantScope>) =>
  ['trainer_progress_comparison', normalizeScope(scope)] as const;

export const TRAINER_PROGRESS_TRACKING_QUERY_KEYS = {
  all: ['trainer_progress_comparison'] as const,
  members: (scope?: Partial<TrainerProgressQueryTenantScope>) =>
    [...scopedPrefix(scope), 'members'] as const,
  snapshots: (memberIds: string[], scope?: Partial<TrainerProgressQueryTenantScope>) =>
    [...scopedPrefix(scope), 'snapshots', [...memberIds].sort()] as const,
  entriesAll: (scope?: Partial<TrainerProgressQueryTenantScope>) =>
    [...scopedPrefix(scope), 'entries'] as const,
  entries: (
    memberId: string,
    params: Omit<TrainerProgressTrackingEntriesQueryParams, 'memberId'>,
    scope?: Partial<TrainerProgressQueryTenantScope>,
  ) => [...TRAINER_PROGRESS_TRACKING_QUERY_KEYS.entriesAll(scope), memberId, params] as const,
  completeHistory: (memberId: string, scope?: Partial<TrainerProgressQueryTenantScope>) =>
    [...TRAINER_PROGRESS_TRACKING_QUERY_KEYS.entriesAll(scope), memberId, 'complete-history'] as const,
  summary: (memberId: string, scope?: Partial<TrainerProgressQueryTenantScope>) =>
    [...scopedPrefix(scope), 'summary', memberId] as const,
} as const;
