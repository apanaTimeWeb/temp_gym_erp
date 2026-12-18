// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager sales module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface SalesQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: SalesQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_SALES_OVERVIEW_QUERY_KEYS.all;
  return [...MANAGER_SALES_OVERVIEW_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_SALES_OVERVIEW_QUERY_KEYS = {
  all: ['manager_sales'] as const,
  scopedAll: (scope?: SalesQueryTenantScope) => scopedPrefix(scope),
  overview: (params?: Record<string, string>, scope?: SalesQueryTenantScope) => [...scopedPrefix(scope), 'overview', params] as const,
  membershipReport: (params?: Record<string, string>, scope?: SalesQueryTenantScope) => [...scopedPrefix(scope), 'membership_report', params] as const,
  pendingPayments: (params?: Record<string, string>, scope?: SalesQueryTenantScope) => [...scopedPrefix(scope), 'pending_payments', params] as const,
  allMemberships: (params?: Record<string, string>, scope?: SalesQueryTenantScope) => [...scopedPrefix(scope), 'all_memberships', params] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerSalesOverviewQueryKeys = MANAGER_SALES_OVERVIEW_QUERY_KEYS;
