// RESPONSIBILITY: Canonical TanStack Query key registry for Weekly Availability server state.
import {
  DEFAULT_WEEKLY_AVAILABILITY_QUERY_SCOPE,
  type TrainerScheduleQueryTenantScope,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityQueryScope';

export type { TrainerScheduleQueryTenantScope };

export interface TrainerScheduleQueryTenantScopeInput {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

const SCHEDULE_SCOPE = 'trainer_schedule' as const;

const normalizeScope = (scope?: TrainerScheduleQueryTenantScopeInput): TrainerScheduleQueryTenantScope => ({
  tenantId: scope?.tenantId?.trim() || DEFAULT_WEEKLY_AVAILABILITY_QUERY_SCOPE.tenantId,
  branchId: scope?.branchId?.trim() || DEFAULT_WEEKLY_AVAILABILITY_QUERY_SCOPE.branchId,
  userId: scope?.userId?.trim() || DEFAULT_WEEKLY_AVAILABILITY_QUERY_SCOPE.userId,
});

const scopedPrefix = (scope?: TrainerScheduleQueryTenantScopeInput) =>
  [SCHEDULE_SCOPE, normalizeScope(scope)] as const;

export const TRAINER_SCHEDULE_QUERY_KEYS = {
  all: (scope?: TrainerScheduleQueryTenantScopeInput) => [...scopedPrefix(scope)] as const,
  schedule: (scope?: TrainerScheduleQueryTenantScopeInput) => [...scopedPrefix(scope), 'schedule'] as const,
} as const;
