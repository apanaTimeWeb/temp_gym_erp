// RESPONSIBILITY: Tenant- & user-scoped TanStack Query v5 key factory for member_attendance_history.
import type { MemberAttendanceQueryTenantScope } from '@/app/frontend_member/member_attendance/attendance_history/types/member_attendance_history.types';

export const MEMBER_ATTENDANCE_HISTORY_QUERY_KEYS = {
  scopedAll: (scope: MemberAttendanceQueryTenantScope = {}) =>
    [
      'member',
      'attendance_history',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: (scope: MemberAttendanceQueryTenantScope = {}) =>
    [...MEMBER_ATTENDANCE_HISTORY_QUERY_KEYS.scopedAll(scope), 'list'] as const,
} as const;
