// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager hr module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface StaffDirectoryQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: StaffDirectoryQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS.all;
  return [...MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS = {
  all: ['manager_hr'] as const,
  scopedAll: (scope?: StaffDirectoryQueryTenantScope) => scopedPrefix(scope),
  detail: (id: string, scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
  staff: <T extends object>(params?: T, scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'staff', params] as const,
  payroll: <T extends object>(params?: T, scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'payroll', params] as const,
  payrolls: (scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'payrolls'] as const,
  summary: (scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'summary'] as const,
  ledger: (staffId: string, range?: string, scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'ledger', staffId, range] as const,
  staffAttendance: (staffId: string, month: string, scope?: StaffDirectoryQueryTenantScope) => [...scopedPrefix(scope), 'staff-attendance', staffId, month] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerStaffPayrollAndAttendanceQueryKeys = MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS;
