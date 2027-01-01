// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminSalesMembershipGrowthReport Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_sales/sales_membership_growth_report/constants/AdminSalesMembershipGrowthReportQueryKeys.ts)

export type AdminSalesMembershipGrowthReportTenantScope = {
  tenantId?: string;
  branchId?: string;
  role?: string;
  userId?: string;
};

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS = {
  all: ['admin_sales'] as const,
  lists: () => [...ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.lists() : [...ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminSalesMembershipGrowthReportTenantScope, ...segments: readonly unknown[]) =>
    [
      ...ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.all,
      {
        tenantId: scope.tenantId ?? 'anonymous',
        branchId: scope.branchId ?? 'all',
        role: scope.role ?? 'guest',
        userId: scope.userId ?? 'anonymous',
      },
      ...segments,
    ] as const,
};

/** Guards placeholderData so previous tenant, branch, role, or user cache entries never leak across switches. */
export function isSameGrowthReportTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminSalesMembershipGrowthReportTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const previousScope = previousQueryKey[1];
  if (!previousScope || typeof previousScope !== 'object') return false;
  const candidate = previousScope as { tenantId?: unknown; branchId?: unknown; role?: unknown; userId?: unknown };
  return (
    candidate.tenantId === (currentScope.tenantId ?? 'anonymous') &&
    candidate.branchId === (currentScope.branchId ?? 'all') &&
    candidate.role === (currentScope.role ?? 'guest') &&
    candidate.userId === (currentScope.userId ?? 'anonymous')
  );
}
