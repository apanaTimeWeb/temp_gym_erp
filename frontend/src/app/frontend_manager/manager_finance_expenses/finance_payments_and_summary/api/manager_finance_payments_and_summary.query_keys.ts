// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager finance module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing tenant/branch/user slots explicitly to isolate cache entries safely.
 */
export interface FinanceQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_QUERY_KEYS = {
  all: ['manager_finance'] as const,
  scopedAll: (scope: FinanceQueryTenantScope = {}) =>
    [
      'manager_finance',
      'scoped',
      scope.tenantId ?? null,
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  payments: <T extends object>(params: T, scope: FinanceQueryTenantScope = {}) =>
    [...MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_QUERY_KEYS.scopedAll(scope), 'payments', params] as const,
  summary: (range: string, startDate = '', endDate = '', scope: FinanceQueryTenantScope = {}) =>
    [...MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_QUERY_KEYS.scopedAll(scope), 'summary', range, startDate, endDate] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerFinancePaymentsAndSummaryQueryKeys = MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_QUERY_KEYS;
