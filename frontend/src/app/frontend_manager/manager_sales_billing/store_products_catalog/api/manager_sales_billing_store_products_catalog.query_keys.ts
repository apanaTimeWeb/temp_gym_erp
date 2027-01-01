// RESPONSIBILITY: Owns the canonical TanStack Query key registry and tenant/branch/user scope guards for store_products_catalog.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @edge-case Normalizes missing tenantId/branchId/userId to explicit sentinel segments (`anon`, `all`, `anon`).
 */
export interface StoreCatalogQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function normalizeScope(scope?: StoreCatalogQueryTenantScope): { tenantId: string; branchId: string; userId: string } {
  return {
    tenantId: scope?.tenantId ?? 'anon',
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? 'anon',
  };
}

function scopedPrefix(scope?: StoreCatalogQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_STORE_PRODUCTS_QUERY_KEYS.all;
  const normalized = normalizeScope(scope);
  return [...MANAGER_STORE_PRODUCTS_QUERY_KEYS.all, normalized.tenantId, normalized.branchId, normalized.userId] as const;
}

/** @description Verifies query-key scope equality so placeholderData never leaks across tenants, branches, or users. */
export function isSameStoreCatalogScope(
  previousKey: readonly unknown[] | undefined,
  scope: StoreCatalogQueryTenantScope,
): boolean {
  if (!previousKey || previousKey.length < 4) return false;
  const normalized = normalizeScope(scope);
  return (
    previousKey[0] === MANAGER_STORE_PRODUCTS_QUERY_KEYS.all[0] &&
    previousKey[1] === normalized.tenantId &&
    previousKey[2] === normalized.branchId &&
    previousKey[3] === normalized.userId
  );
}

export const MANAGER_STORE_PRODUCTS_QUERY_KEYS = {
  all: ['manager_store_products_catalog'] as const,
  scopedAll: (scope?: StoreCatalogQueryTenantScope) => scopedPrefix(scope),
  products: <T extends object>(params: T, scope?: StoreCatalogQueryTenantScope) => [...scopedPrefix(scope), 'products', params] as const,
  summary: (scope?: StoreCatalogQueryTenantScope) => [...scopedPrefix(scope), 'summary'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerStoreProductsQueryKeys = MANAGER_STORE_PRODUCTS_QUERY_KEYS;
