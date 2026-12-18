// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for the Manager expenses module.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so expense caches remain isolated across accounts and tenants.
 * @dependencies Consumed by expense_register_and_reporting query and mutation hooks.
 * @edge-case Preserves root namespace ['manager_expenses'] and normalizes nullable scope fields.
 */
export interface ExpenseRegisterQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS = {
  all: ['manager_expenses'] as const,
  scopedAll: (scope: ExpenseRegisterQueryTenantScope = {}) =>
    ['manager_expenses', 'scoped', scope.tenantId ?? null, scope.userId ?? null] as const,
  list: (params?: Record<string, string>, scope: ExpenseRegisterQueryTenantScope = {}) =>
    [...MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  stats: (params?: Record<string, string>, scope: ExpenseRegisterQueryTenantScope = {}) =>
    [...MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS.scopedAll(scope), 'stats', params] as const,
  detail: (id: string, scope: ExpenseRegisterQueryTenantScope = {}) =>
    [...MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerExpenseRegisterAndReportingQueryKeys = MANAGER_EXPENSE_REGISTER_AND_REPORTING_QUERY_KEYS;
