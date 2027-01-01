// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Member Attendance server state.
import type { TrainerAttendanceQueryParams } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceQueryTypes';
import {
  DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE,
  type TrainerAttendanceQueryTenantScope,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceQueryScope';

export type { TrainerAttendanceQueryTenantScope };

export interface TrainerAttendanceQueryTenantScopeInput {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

const ATTENDANCE_SCOPE = 'trainer_attendance' as const;

const normalizeScope = (scope?: TrainerAttendanceQueryTenantScopeInput): TrainerAttendanceQueryTenantScope => ({
  tenantId: scope?.tenantId?.trim() || DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE.tenantId,
  branchId: scope?.branchId?.trim() || DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE.branchId,
  userId: scope?.userId?.trim() || DEFAULT_TRAINER_MEMBER_ATTENDANCE_QUERY_SCOPE.userId,
});

const scopedPrefix = (scope?: TrainerAttendanceQueryTenantScopeInput) =>
  [ATTENDANCE_SCOPE, normalizeScope(scope)] as const;

export const TRAINER_ATTENDANCE_QUERY_KEYS = {
  all: (scope?: TrainerAttendanceQueryTenantScopeInput) => [...scopedPrefix(scope)] as const,
  recordsAll: (scope?: TrainerAttendanceQueryTenantScopeInput) => [...scopedPrefix(scope), 'records'] as const,
  records: (params: TrainerAttendanceQueryParams, scope?: TrainerAttendanceQueryTenantScopeInput) =>
    [...scopedPrefix(scope), 'records', params] as const,
  stats: (scope?: TrainerAttendanceQueryTenantScopeInput) => [...scopedPrefix(scope), 'stats'] as const,
  myHistoryAll: (scope?: TrainerAttendanceQueryTenantScopeInput) => [...scopedPrefix(scope), 'my-history'] as const,
  myHistory: (staffId: string, scope?: TrainerAttendanceQueryTenantScopeInput) =>
    [...scopedPrefix(scope), 'my-history', staffId] as const,
  members: (scope?: TrainerAttendanceQueryTenantScopeInput) => [...scopedPrefix(scope), 'members'] as const,
} as const;
