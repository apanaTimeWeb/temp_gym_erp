/**
 * @description Canonical query-key registry for Superadmin Reports server state.
 * @invariant Every report query includes active tenant/actor scope and request-shaping parameters in the cache identity.
 */
export interface SuperadminAnalyticsReportsScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminAnalyticsReportsScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS = {
  all: ['superadmin_analytics_reports'] as const,
  scoped: (scope?: SuperadminAnalyticsReportsScope) =>
    ['superadmin_analytics_reports', resolveScopeKey(scope)] as const,
  revenue: (queryParams: Readonly<Record<string, string>>) => ['superadmin_analytics_reports', 'revenue', queryParams] as const,
  cancellations: (queryParams: Readonly<Record<string, string>>) => ['superadmin_analytics_reports', 'cancellations', queryParams] as const,
  health: (queryParams: Readonly<Record<string, string>>) => ['superadmin_analytics_reports', 'health', queryParams] as const,
  scopedRevenue: (scope: SuperadminAnalyticsReportsScope | undefined, queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_analytics_reports', resolveScopeKey(scope), 'revenue', queryParams] as const,
  scopedCancellations: (scope: SuperadminAnalyticsReportsScope | undefined, queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_analytics_reports', resolveScopeKey(scope), 'cancellations', queryParams] as const,
  scopedHealth: (scope: SuperadminAnalyticsReportsScope | undefined, queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_analytics_reports', resolveScopeKey(scope), 'health', queryParams] as const,
} as const;
