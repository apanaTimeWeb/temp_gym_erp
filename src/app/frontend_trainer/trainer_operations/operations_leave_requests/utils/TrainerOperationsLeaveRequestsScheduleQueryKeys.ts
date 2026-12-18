// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Leave Requests server state.
export interface TrainerScheduleQueryTenantScope {
  tenantId?: string;
  userId?: string;
}

const SCHEDULE_SCOPE = 'trainer_schedule' as const;

const scopedPrefix = (scope?: TrainerScheduleQueryTenantScope) =>
  scope?.tenantId || scope?.userId
    ? ([SCHEDULE_SCOPE, { tenantId: scope.tenantId ?? '', userId: scope.userId ?? '' }] as const)
    : ([SCHEDULE_SCOPE] as const);

export const TRAINER_SCHEDULE_QUERY_KEYS = {
  all: (scope?: TrainerScheduleQueryTenantScope) => [...scopedPrefix(scope)] as const,
  schedule: (scope?: TrainerScheduleQueryTenantScope) => [...scopedPrefix(scope), 'schedule'] as const,
} as const;
