// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager store module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface StoreOrderQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: StoreOrderQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_STORE_PRODUCTS_QUERY_KEYS.all;
  return [...MANAGER_STORE_PRODUCTS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_STORE_PRODUCTS_QUERY_KEYS = {
  all: ['manager_store'] as const,
  scopedAll: (scope?: StoreOrderQueryTenantScope) => scopedPrefix(scope),
  products: <T extends object>(params: T, scope?: StoreOrderQueryTenantScope) => [...scopedPrefix(scope), 'products', params] as const,
  orders: <T extends object>(params: T, scope?: StoreOrderQueryTenantScope) => [...scopedPrefix(scope), 'orders', params] as const,
  summary: (scope?: StoreOrderQueryTenantScope) => [...scopedPrefix(scope), 'summary'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerStoreProductsQueryKeys = MANAGER_STORE_PRODUCTS_QUERY_KEYS;
