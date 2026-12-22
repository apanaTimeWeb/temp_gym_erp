// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Leave Requests server state.
import {
  DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE,
  type TrainerScheduleQueryTenantScope,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsQueryScope';

export type { TrainerScheduleQueryTenantScope };

const SCHEDULE_SCOPE = 'trainer_schedule' as const;

const scopedPrefix = (scope?: Partial<TrainerScheduleQueryTenantScope>) =>
  [
    SCHEDULE_SCOPE,
    {
      tenantId: scope?.tenantId?.trim() || DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE.tenantId,
      branchId: scope?.branchId?.trim() || DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE.branchId,
      userId: scope?.userId?.trim() || DEFAULT_TRAINER_LEAVE_REQUESTS_QUERY_SCOPE.userId,
    },
  ] as const;

export const TRAINER_SCHEDULE_QUERY_KEYS = {
  all: (scope?: Partial<TrainerScheduleQueryTenantScope>) => [...scopedPrefix(scope)] as const,
  schedule: (scope?: Partial<TrainerScheduleQueryTenantScope>) =>
    [...scopedPrefix(scope), 'schedule'] as const,
} as const;
