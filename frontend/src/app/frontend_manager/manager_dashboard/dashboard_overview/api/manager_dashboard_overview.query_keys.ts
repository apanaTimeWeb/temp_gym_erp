// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for the Manager dashboard overview module.
/**
 * @description Provides stable, tenant-, branch-, and user-scoped query-key factories so dashboard analytics caches never collide across accounts.
 * @dependencies None; consumed by module-owned query hooks.
 * @edge-case Preserves root namespace ['manager_dashboard'] and normalizes nullable scope fields.
 */
export interface DashboardOverviewQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_DASHBOARD_OVERVIEW_QUERY_KEYS = {
  all: ['manager_dashboard'] as const,
  scopedAll: (scope: DashboardOverviewQueryTenantScope = {}) =>
    [
      'manager_dashboard',
      'overview',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  stats: (params?: Record<string, string>, scope: DashboardOverviewQueryTenantScope = {}) =>
    [...MANAGER_DASHBOARD_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'stats', params] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerDashboardOverviewQueryKeys = MANAGER_DASHBOARD_OVERVIEW_QUERY_KEYS;
