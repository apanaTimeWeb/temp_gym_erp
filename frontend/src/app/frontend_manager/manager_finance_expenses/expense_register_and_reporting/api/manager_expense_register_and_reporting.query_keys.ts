// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for expense_register_and_reporting.
export interface ExpenseRegisterQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS = {
  all: ['manager_expenses'] as const,
  scopedAll: (scope: ExpenseRegisterQueryTenantScope = {}) =>
    [
      'manager_expenses',
      'scoped',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: (params?: Record<string, string>, scope: ExpenseRegisterQueryTenantScope = {}) =>
    [...MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  stats: (params?: Record<string, string>, scope: ExpenseRegisterQueryTenantScope = {}) =>
    [...MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS.scopedAll(scope), 'stats', params] as const,
  detail: (id: string, scope: ExpenseRegisterQueryTenantScope = {}) =>
    [...MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerExpenseRegisterAndReportingQueryKeys = MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS;
