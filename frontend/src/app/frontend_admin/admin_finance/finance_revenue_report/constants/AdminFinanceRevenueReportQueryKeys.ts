// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminReports Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_finance/finance_revenue_report/constants/AdminFinanceRevenueReportQueryKeys.ts)

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export interface AdminFinanceRevenueReportQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS = {
  all: ['admin_reports'] as const,
  lists: () => [...ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.lists() : [...ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminFinanceRevenueReportQueryTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_FINANCE_REVENUE_REPORT_QUERY_KEYS.all, { tenantId: scope.tenantId ?? 'anonymous', userId: scope.userId ?? 'anonymous' }, ...segments] as const,
};

export function isSameRevenueReportTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinanceRevenueReportQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const candidate = previousQueryKey[1];
  if (!candidate || typeof candidate !== 'object') return false;
  const prev = candidate as { tenantId?: unknown; userId?: unknown };
  return (
    prev.tenantId === (currentScope.tenantId ?? 'anonymous') &&
    prev.userId === (currentScope.userId ?? 'anonymous')
  );
}
