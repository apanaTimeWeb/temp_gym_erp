// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminSubscriptions Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_finance/finance_subscription_payment_methods/constants/AdminSubscriptionsManagementQueryKeys.ts)

/**
 * Tenant-identity scope boundary included in query cache keys to prevent cross-tenant or cross-session cache leakage.
 */
export interface AdminSubscriptionsQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_SUBSCRIPTIONS_QUERY_KEYS = {
  all: ['admin_subscriptions'] as const,
  lists: () => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists() : [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminSubscriptionsQueryTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_SUBSCRIPTIONS_QUERY_KEYS.all, { tenantId: scope.tenantId ?? null, userId: scope.userId ?? null }, ...segments] as const,
};
