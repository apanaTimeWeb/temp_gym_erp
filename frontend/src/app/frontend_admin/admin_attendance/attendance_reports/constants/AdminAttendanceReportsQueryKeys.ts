// RESPONSIBILITY: Canonical TanStack Query key registry scoped by tenant, branch, and user identity for attendance_reports.
// DATA FLOW: feature hook/API/component → tenant-scoped query keys → isolated TanStack Query cache entries.

export interface AttendanceReportsQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

function normalizeScope(scope?: AttendanceReportsQueryTenantScope) {
  return [
    scope?.tenantId?.trim() || 'default-tenant',
    scope?.branchId?.trim() || 'all-branches',
    scope?.userId?.trim() || 'anon-user',
  ] as const;
}

/**
 * Provides one stable, tenant-isolated cache-key construction surface with explicit list/detail boundaries.
 */
export const ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS = {
  all: ['admin_attendance', 'attendance_reports'] as const,
  scopedAll: (scope?: AttendanceReportsQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.all, ...normalizeScope(scope)] as const,
  lists: (scope?: AttendanceReportsQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  list: (filters?: unknown, scope?: AttendanceReportsQueryTenantScope) =>
    filters === undefined
      ? ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.lists(scope)
      : ([...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.lists(scope), filters] as const),
  details: (scope?: AttendanceReportsQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.scopedAll(scope), 'detail'] as const,
  detail: (id: string, scope?: AttendanceReportsQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.details(scope), id] as const,
  key: (...segments: readonly unknown[]) =>
    [...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AttendanceReportsQueryTenantScope | undefined, ...segments: readonly unknown[]) =>
    [...ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.scopedAll(scope), ...segments] as const,
};
