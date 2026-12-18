// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager store module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface StoreCatalogQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: StoreCatalogQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_STORE_PRODUCTS_QUERY_KEYS.all;
  return [...MANAGER_STORE_PRODUCTS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_STORE_PRODUCTS_QUERY_KEYS = {
  all: ['manager_store_products_catalog'] as const,
  scopedAll: (scope?: StoreCatalogQueryTenantScope) => scopedPrefix(scope),
  products: <T extends object>(params: T, scope?: StoreCatalogQueryTenantScope) => [...scopedPrefix(scope), 'products', params] as const,
  summary: (scope?: StoreCatalogQueryTenantScope) => [...scopedPrefix(scope), 'summary'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerStoreProductsQueryKeys = MANAGER_STORE_PRODUCTS_QUERY_KEYS;
