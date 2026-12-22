// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager payroll_and_ledger module.
/**
 * @description Provides stable, module-namespaced query-key factories scoped by tenant, branch, and user.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Defaults missing branchId to 'all' and missing tenantId/userId to 'anon'.
 */
export interface HrPayrollQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: HrPayrollQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS.all;
  return [
    ...MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

/**
 * @description Checks whether two payroll/ledger query scopes match across tenant, branch, and user boundaries.
 */
export function isSamePayrollScope(a?: HrPayrollQueryTenantScope | null, b?: HrPayrollQueryTenantScope | null): boolean {
  if (!a || !b) return false;
  return (
    (a.tenantId ?? 'anon') === (b.tenantId ?? 'anon')
    && (a.branchId ?? 'all') === (b.branchId ?? 'all')
    && (a.userId ?? 'anon') === (b.userId ?? 'anon')
  );
}

export const MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS = {
  all: ['manager_hr'] as const,
  scopedAll: (scope?: HrPayrollQueryTenantScope) => scopedPrefix(scope),
  detail: (id: string, scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
  staff: <T extends object>(params?: T, scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'staff', params] as const,
  payroll: <T extends object>(params?: T, scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'payroll', params] as const,
  payrolls: (scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'payrolls'] as const,
  summary: (scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'summary'] as const,
  ledger: (staffId: string, range?: string, scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'ledger', staffId, range] as const,
  staffAttendance: (staffId: string, month: string, scope?: HrPayrollQueryTenantScope) => [...scopedPrefix(scope), 'staff-attendance', staffId, month] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerStaffPayrollAndAttendanceQueryKeys = MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_QUERY_KEYS;
