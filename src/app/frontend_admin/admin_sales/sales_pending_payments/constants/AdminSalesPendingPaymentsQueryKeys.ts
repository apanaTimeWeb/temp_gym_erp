// RESPONSIBILITY: Canonical TanStack Query key registry for the Sales Pending Payments feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior

/**
 * Provides one stable, tenant/session-scoped cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS = {
  all: ['admin_sales_pending_payments'] as const,
  scopedAll: (scopeId: string) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.all, scopeId] as const,
  lists: (scopeId: string) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedAll(scopeId), 'list'] as const,
  list: (scopeId: string, filters?: unknown) =>
    filters === undefined
      ? ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.lists(scopeId)
      : [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.lists(scopeId), filters] as const,
  details: (scopeId: string) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedAll(scopeId), 'detail'] as const,
  detail: (scopeId: string, id: string) => [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.details(scopeId), id] as const,
  scopedKey: (scopeId: string, ...segments: readonly unknown[]) =>
    [...ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedAll(scopeId), ...segments] as const,
};
