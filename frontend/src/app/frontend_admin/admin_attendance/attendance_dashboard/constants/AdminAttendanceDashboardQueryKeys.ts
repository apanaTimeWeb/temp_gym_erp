// RESPONSIBILITY: Canonical TanStack Query key registry scoped by tenant, branch, and user identity for attendance_dashboard.
// DATA FLOW: feature hook/API/component → tenant-scoped query keys → isolated TanStack Query cache entries.

export interface AttendanceQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

function normalizeScope(scope?: AttendanceQueryTenantScope) {
  return [
    scope?.tenantId?.trim() || 'default-tenant',
    scope?.branchId?.trim() || 'all-branches',
    scope?.userId?.trim() || 'anon-user',
  ] as const;
}

/**
 * Provides one stable, tenant-isolated cache-key construction surface.
 * @remarks Every server-state consumer in this feature must include active tenant/branch/user scope.
 */
export const ADMIN_ATTENDANCE_QUERY_KEYS = {
  all: ['admin_attendance', 'attendance_dashboard'] as const,
  scopedAll: (scope?: AttendanceQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.all, ...normalizeScope(scope)] as const,
  lists: (scope?: AttendanceQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  list: (filters?: unknown, scope?: AttendanceQueryTenantScope) =>
    filters === undefined
      ? ADMIN_ATTENDANCE_QUERY_KEYS.lists(scope)
      : ([...ADMIN_ATTENDANCE_QUERY_KEYS.lists(scope), filters] as const),
  details: (scope?: AttendanceQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(scope), 'detail'] as const,
  detail: (id: string, scope?: AttendanceQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.details(scope), id] as const,
  staffLists: (scope?: AttendanceQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(scope), 'staff-list'] as const,
  staffList: (filters?: unknown, scope?: AttendanceQueryTenantScope) =>
    filters === undefined
      ? ADMIN_ATTENDANCE_QUERY_KEYS.staffLists(scope)
      : ([...ADMIN_ATTENDANCE_QUERY_KEYS.staffLists(scope), filters] as const),
  staffOptions: (scope?: AttendanceQueryTenantScope) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(scope), 'staff-options'] as const,
  key: (...segments: readonly unknown[]) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AttendanceQueryTenantScope | undefined, ...segments: readonly unknown[]) =>
    [...ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(scope), ...segments] as const,
};
