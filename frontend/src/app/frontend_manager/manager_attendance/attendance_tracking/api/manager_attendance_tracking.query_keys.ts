// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager attendance_tracking module.
export interface AttendanceQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

function buildScopeKey(scope?: AttendanceQueryTenantScope) {
  if (!scope) return null;
  return {
    tenantId: scope.tenantId ?? null,
    branchId: scope.branchId ?? 'all',
    userId: scope.userId ?? 'anon',
  } as const;
}

export const MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS = {
  all: ['manager_attendance'] as const,
  scopedAll: (scope?: AttendanceQueryTenantScope) =>
    scope ? (['manager_attendance', buildScopeKey(scope)] as const) : MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS.all,
  list: (params?: Record<string, string>, scope?: AttendanceQueryTenantScope) =>
    [...MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  todayStats: (scope?: AttendanceQueryTenantScope, range?: string) =>
    [...MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS.scopedAll(scope), 'todayStats', range ?? 'this_month'] as const,
  history: (userId: string, type: string, month: string, scope?: AttendanceQueryTenantScope) =>
    [...MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS.scopedAll(scope), 'history', userId, type, month] as const,
  members: (params?: Record<string, string>, scope?: AttendanceQueryTenantScope) =>
    [...MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS.scopedAll(scope), 'members', params] as const,
  staff: (params?: Record<string, string>, scope?: AttendanceQueryTenantScope) =>
    [...MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS.scopedAll(scope), 'staff', params] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerAttendanceTrackingQueryKeys = MANAGER_ATTENDANCE_TRACKING_QUERY_KEYS;
