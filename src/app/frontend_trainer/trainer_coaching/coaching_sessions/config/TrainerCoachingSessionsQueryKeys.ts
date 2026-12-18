// RESPONSIBILITY: Canonical tenant/user-scoped TanStack Query key registry for Trainer Sessions server state.
import type { TrainerSessionsListQueryParams } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsListQueryParams';

export interface TrainerSessionsQueryTenantScope {
  tenantId?: string;
  userId?: string;
}

const scopedPrefix = (scope?: TrainerSessionsQueryTenantScope) =>
  scope ? (['trainer_sessions', scope] as const) : (['trainer_sessions'] as const);

export const TRAINER_SESSIONS_QUERY_KEYS = {
  all: ['trainer_sessions'] as const,
  lists: (scope?: TrainerSessionsQueryTenantScope) =>
    [...scopedPrefix(scope), 'list'] as const,
  list: (params: TrainerSessionsListQueryParams, scope?: TrainerSessionsQueryTenantScope) =>
    [...TRAINER_SESSIONS_QUERY_KEYS.lists(scope), params] as const,
  members: (scope?: TrainerSessionsQueryTenantScope) =>
    [...scopedPrefix(scope), 'membersBasic'] as const,
  bookingRequests: (scope?: TrainerSessionsQueryTenantScope) =>
    [...scopedPrefix(scope), 'bookingRequests'] as const,
  kpiAll: (scope?: TrainerSessionsQueryTenantScope) =>
    [...scopedPrefix(scope), 'kpiPeriod'] as const,
  kpiPeriod: (startDate: string, endDate: string, scope?: TrainerSessionsQueryTenantScope) =>
    [...TRAINER_SESSIONS_QUERY_KEYS.kpiAll(scope), { startDate, endDate }] as const,
} as const;
