// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for Manager maintenance requests.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or resources.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing `branchId` to `'all'` and missing `tenantId`/`userId` to `'anon'`.
 */
export interface MaintenanceQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

const DEFAULT_MAINTENANCE_SCOPE: MaintenanceQueryTenantScope = { tenantId: null, branchId: null, userId: null };

export const MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS = {
  all: ['manager_maintenance'] as const,
  scopedAll: (scope: MaintenanceQueryTenantScope = DEFAULT_MAINTENANCE_SCOPE) =>
    [
      ...MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.all,
      scope.tenantId ?? 'anon',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  lists: (scope: MaintenanceQueryTenantScope = DEFAULT_MAINTENANCE_SCOPE) =>
    [...MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  details: (id: string, scope: MaintenanceQueryTenantScope = DEFAULT_MAINTENANCE_SCOPE) =>
    [...MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;

/**
 * @description Checks whether a cached query key belongs to the active tenant/branch/user scope.
 * @dependencies Uses `MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.scopedAll`.
 * @edge-case Returns false when `queryKey` is undefined or shorter than the 4-segment scoped prefix.
 */
export function isSameMaintenanceScope(
  queryKey: readonly unknown[] | undefined,
  scope: MaintenanceQueryTenantScope,
): boolean {
  if (!queryKey) return false;
  const expected = MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS.scopedAll(scope);
  return expected.every((segment, index) => queryKey[index] === segment);
}

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerMaintenanceRequestsQueryKeys = MANAGER_MAINTENANCE_REQUESTS_QUERY_KEYS;
