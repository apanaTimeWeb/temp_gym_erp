// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager reports module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface ReportsQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: ReportsQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_REPORTS_OVERVIEW_QUERY_KEYS.all;
  return [...MANAGER_REPORTS_OVERVIEW_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_REPORTS_OVERVIEW_QUERY_KEYS = {
  all: ['manager_reports'] as const,
  scopedAll: (scope?: ReportsQueryTenantScope) => scopedPrefix(scope),
  summary: <T extends object>(params?: T, scope?: ReportsQueryTenantScope) => [...scopedPrefix(scope), 'summary', params] as const,
  report: (reportId: string, range?: string, scope?: ReportsQueryTenantScope) => [...scopedPrefix(scope), 'report', reportId, range] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerReportsOverviewQueryKeys = MANAGER_REPORTS_OVERVIEW_QUERY_KEYS;
