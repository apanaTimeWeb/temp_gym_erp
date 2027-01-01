// RESPONSIBILITY: Canonical TanStack Query key registry and tenant/user scope guard for sales_membership_report.
// DATA FLOW: feature hook/API/component → stable scoped cache keys → isolated cache & placeholderData guard.

export interface AdminSalesMembershipReportTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly role?: string;
  readonly userId?: string;
}

export function isSameMembershipReportTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminSalesMembershipReportTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const prevScope = previousQueryKey[1];
  if (typeof prevScope !== 'object' || prevScope === null) return false;
  const candidate = prevScope as Partial<AdminSalesMembershipReportTenantScope>;
  return (
    candidate.tenantId === currentScope.tenantId &&
    candidate.branchId === currentScope.branchId &&
    candidate.role === currentScope.role &&
    candidate.userId === currentScope.userId
  );
}

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_SALES_QUERY_KEYS = {
  all: ['admin_sales'] as const,
  lists: () => [...ADMIN_SALES_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_SALES_QUERY_KEYS.lists() : [...ADMIN_SALES_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_SALES_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_SALES_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_SALES_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminSalesMembershipReportTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_SALES_QUERY_KEYS.all, scope, ...segments] as const,
};
