// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminFinance Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_finance/finance_summary/constants/AdminFinanceOverviewQueryKeys.ts)

export interface AdminFinanceSummaryQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  role?: string;
}

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_FINANCE_QUERY_KEYS = {
  all: ['admin_finance'] as const,
  lists: () => [...ADMIN_FINANCE_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_FINANCE_QUERY_KEYS.lists() : [...ADMIN_FINANCE_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_FINANCE_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_FINANCE_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_FINANCE_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminFinanceSummaryQueryTenantScope, ...segments: readonly unknown[]) => [
    ...ADMIN_FINANCE_QUERY_KEYS.all,
    scope.tenantId ?? 'default',
    scope.branchId ?? 'all',
    scope.role ?? 'admin',
    ...segments,
  ] as const,
};
