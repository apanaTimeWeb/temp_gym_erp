// RESPONSIBILITY: Owns the canonical TanStack Query key registry and tenant/branch/user scope guards for sales_overview.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing tenantId/branchId/userId to explicit sentinel segments (`anon`, `all`, `anon`) for deterministic cache isolation.
 */
export interface SalesQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function normalizeScope(scope?: SalesQueryTenantScope): { tenantId: string; branchId: string; userId: string } {
  return {
    tenantId: scope?.tenantId ?? 'anon',
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? 'anon',
  };
}

function scopedPrefix(scope?: SalesQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_SALES_OVERVIEW_QUERY_KEYS.all;
  const normalized = normalizeScope(scope);
  return [...MANAGER_SALES_OVERVIEW_QUERY_KEYS.all, normalized.tenantId, normalized.branchId, normalized.userId] as const;
}

/** @description Compares a previous query key against the active scope so placeholderData never leaks across tenants, branches, or users. */
export function isSameSalesScope(
  previousKey: readonly unknown[] | undefined,
  scope: SalesQueryTenantScope,
): boolean {
  if (!previousKey || previousKey.length < 4) return false;
  const normalized = normalizeScope(scope);
  return (
    previousKey[0] === MANAGER_SALES_OVERVIEW_QUERY_KEYS.all[0] &&
    previousKey[1] === normalized.tenantId &&
    previousKey[2] === normalized.branchId &&
    previousKey[3] === normalized.userId
  );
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
