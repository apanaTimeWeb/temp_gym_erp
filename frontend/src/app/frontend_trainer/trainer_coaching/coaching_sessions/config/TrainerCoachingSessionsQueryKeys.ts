// RESPONSIBILITY: Canonical tenant/branch/user-scoped TanStack Query key registry for Trainer Sessions server state.
import type {
  TrainerSessionsListQueryParams,
  TrainerSessionsQueryTenantScope,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsListQueryParams';

const DEFAULT_SCOPE: TrainerSessionsQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

const normalizeScope = (scope?: Partial<TrainerSessionsQueryTenantScope>): TrainerSessionsQueryTenantScope => ({
  tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
  branchId: scope?.branchId ?? DEFAULT_SCOPE.branchId,
  userId: scope?.userId ?? DEFAULT_SCOPE.userId,
});

const scopedPrefix = (scope?: Partial<TrainerSessionsQueryTenantScope>) =>
  ['trainer_sessions', normalizeScope(scope)] as const;

export const TRAINER_SESSIONS_QUERY_KEYS = {
  all: ['trainer_sessions'] as const,
  lists: (scope?: Partial<TrainerSessionsQueryTenantScope>) =>
    [...scopedPrefix(scope), 'list'] as const,
  list: (params: TrainerSessionsListQueryParams, scope?: Partial<TrainerSessionsQueryTenantScope>) =>
    [...TRAINER_SESSIONS_QUERY_KEYS.lists(scope), params] as const,
  members: (scope?: Partial<TrainerSessionsQueryTenantScope>) =>
    [...scopedPrefix(scope), 'membersBasic'] as const,
  bookingRequests: (scope?: Partial<TrainerSessionsQueryTenantScope>) =>
    [...scopedPrefix(scope), 'bookingRequests'] as const,
  kpiAll: (scope?: Partial<TrainerSessionsQueryTenantScope>) =>
    [...scopedPrefix(scope), 'kpiPeriod'] as const,
  kpiPeriod: (startDate: string, endDate: string, scope?: Partial<TrainerSessionsQueryTenantScope>) =>
    [...TRAINER_SESSIONS_QUERY_KEYS.kpiAll(scope), { startDate, endDate }] as const,
} as const;
