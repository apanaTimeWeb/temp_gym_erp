// RESPONSIBILITY: Canonical TanStack Query key registry and tenant/user scope guard for sales_pending_payments.
// DATA FLOW: feature hook/API/component → stable scoped cache keys → isolated cache & placeholderData guard.

export interface AdminSalesPendingPaymentsTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly role?: string;
  readonly userId?: string;
}

export function isSamePendingPaymentsTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminSalesPendingPaymentsTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const prevScope = previousQueryKey[1];
  if (typeof prevScope !== 'object' || prevScope === null) return false;
  const candidate = prevScope as Partial<AdminSalesPendingPaymentsTenantScope>;
  return (
    candidate.tenantId === currentScope.tenantId &&
    candidate.branchId === currentScope.branchId &&
    candidate.role === currentScope.role &&
    candidate.userId === currentScope.userId
  );
}

/**
 * Provides one stable, tenant/session-scoped cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS = {
  all: ['admin_sales_pending_payments'] as const,
  scopedAll: (scope: string | AdminSalesPendingPaymentsTenantScope) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.all, scope] as const,
  lists: (scope: string | AdminSalesPendingPaymentsTenantScope) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  list: (scope: string | AdminSalesPendingPaymentsTenantScope, filters?: unknown) =>
    filters === undefined
      ? ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.lists(scope)
      : [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.lists(scope), filters] as const,
  details: (scope: string | AdminSalesPendingPaymentsTenantScope) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedAll(scope), 'detail'] as const,
  detail: (scope: string | AdminSalesPendingPaymentsTenantScope, id: string) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.details(scope), id] as const,
  scopedKey: (scope: string | AdminSalesPendingPaymentsTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedAll(scope), ...segments] as const,
};
