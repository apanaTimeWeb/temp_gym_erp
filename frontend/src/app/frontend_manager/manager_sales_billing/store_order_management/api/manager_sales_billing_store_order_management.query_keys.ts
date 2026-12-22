// RESPONSIBILITY: Owns the canonical TanStack Query key registry and tenant/branch/user scope guards for store_order_management.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @edge-case Normalizes missing tenantId/branchId/userId to explicit sentinel segments (`anon`, `all`, `anon`).
 */
export interface StoreOrderQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function normalizeScope(scope?: StoreOrderQueryTenantScope): { tenantId: string; branchId: string; userId: string } {
  return {
    tenantId: scope?.tenantId ?? 'anon',
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? 'anon',
  };
}

function scopedPrefix(scope?: StoreOrderQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_STORE_PRODUCTS_QUERY_KEYS.all;
  const normalized = normalizeScope(scope);
  return [...MANAGER_STORE_PRODUCTS_QUERY_KEYS.all, normalized.tenantId, normalized.branchId, normalized.userId] as const;
}

/** @description Verifies query-key scope equality so placeholderData never leaks across tenants, branches, or users. */
export function isSameStoreOrderScope(
  previousKey: readonly unknown[] | undefined,
  scope: StoreOrderQueryTenantScope,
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
  all: ['manager_store'] as const,
  scopedAll: (scope?: StoreOrderQueryTenantScope) => scopedPrefix(scope),
  products: <T extends object>(params: T, scope?: StoreOrderQueryTenantScope) => [...scopedPrefix(scope), 'products', params] as const,
  orders: <T extends object>(params: T, scope?: StoreOrderQueryTenantScope) => [...scopedPrefix(scope), 'orders', params] as const,
  summary: (scope?: StoreOrderQueryTenantScope) => [...scopedPrefix(scope), 'summary'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerStoreProductsQueryKeys = MANAGER_STORE_PRODUCTS_QUERY_KEYS;
