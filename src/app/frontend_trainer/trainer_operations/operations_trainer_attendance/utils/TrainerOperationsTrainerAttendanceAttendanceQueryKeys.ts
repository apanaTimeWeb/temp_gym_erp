// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Attendance server state.
import type { TrainerAttendanceQueryParams } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceQueryTypes';

export interface TrainerAttendanceQueryTenantScope {
  tenantId?: string;
  userId?: string;
}

const ATTENDANCE_SCOPE = 'trainer_attendance' as const;

const scopedPrefix = (scope?: TrainerAttendanceQueryTenantScope) =>
  scope?.tenantId || scope?.userId
    ? ([ATTENDANCE_SCOPE, { tenantId: scope.tenantId ?? '', userId: scope.userId ?? '' }] as const)
    : ([ATTENDANCE_SCOPE] as const);

export const TRAINER_ATTENDANCE_QUERY_KEYS = {
  all: (scope?: TrainerAttendanceQueryTenantScope) => [...scopedPrefix(scope)] as const,
  recordsAll: (scope?: TrainerAttendanceQueryTenantScope) => [...scopedPrefix(scope), 'records'] as const,
  records: (params: TrainerAttendanceQueryParams, scope?: TrainerAttendanceQueryTenantScope) =>
    [...scopedPrefix(scope), 'records', params] as const,
  stats: (scope?: TrainerAttendanceQueryTenantScope) => [...scopedPrefix(scope), 'stats'] as const,
  myHistoryAll: (scope?: TrainerAttendanceQueryTenantScope) => [...scopedPrefix(scope), 'my-history'] as const,
  myHistory: (staffId: string, scope?: TrainerAttendanceQueryTenantScope) =>
    [...scopedPrefix(scope), 'my-history', staffId] as const,
  members: (scope?: TrainerAttendanceQueryTenantScope) => [...scopedPrefix(scope), 'members'] as const,
} as const;
