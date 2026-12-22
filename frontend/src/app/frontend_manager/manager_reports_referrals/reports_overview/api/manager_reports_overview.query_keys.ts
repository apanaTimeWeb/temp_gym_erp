// RESPONSIBILITY: Owns the canonical TanStack Query key registry and tenant/branch/user scope guards for reports_overview.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing tenantId/branchId/userId to explicit sentinel segments (`anon`, `all`, `anon`) for deterministic cache isolation.
 */
export interface ReportsQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function normalizeScope(scope?: ReportsQueryTenantScope): { tenantId: string; branchId: string; userId: string } {
  return {
    tenantId: scope?.tenantId ?? 'anon',
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? 'anon',
  };
}

function scopedPrefix(scope?: ReportsQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_REPORTS_OVERVIEW_QUERY_KEYS.all;
  const normalized = normalizeScope(scope);
  return [...MANAGER_REPORTS_OVERVIEW_QUERY_KEYS.all, normalized.tenantId, normalized.branchId, normalized.userId] as const;
}

/** @description Compares two normalized report cache scopes so placeholderData never leaks across tenants, branches, or users. */
export function isSameReportsScope(
  previousKey: readonly unknown[] | undefined,
  scope: ReportsQueryTenantScope,
): boolean {
  if (!previousKey || previousKey.length < 4) return false;
  const normalized = normalizeScope(scope);
  return (
    previousKey[0] === MANAGER_REPORTS_OVERVIEW_QUERY_KEYS.all[0] &&
    previousKey[1] === normalized.tenantId &&
    previousKey[2] === normalized.branchId &&
    previousKey[3] === normalized.userId
  );
}

export const MANAGER_REPORTS_OVERVIEW_QUERY_KEYS = {
  all: ['manager_reports'] as const,
  scopedAll: (scope?: ReportsQueryTenantScope) => scopedPrefix(scope),
  summary: <T extends object>(params?: T, scope?: ReportsQueryTenantScope) => [...scopedPrefix(scope), 'summary', params] as const,
  report: (reportId: string, range?: string, scope?: ReportsQueryTenantScope) => [...scopedPrefix(scope), 'report', reportId, range] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerReportsOverviewQueryKeys = MANAGER_REPORTS_OVERVIEW_QUERY_KEYS;
