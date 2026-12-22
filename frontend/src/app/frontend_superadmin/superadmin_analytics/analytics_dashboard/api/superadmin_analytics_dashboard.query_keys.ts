/**
 * @description Canonical TanStack Query key registry strictly scoped to analytics_dashboard.
 * @invariant Query identity preserves tenant/actor scope and every request-shaping date parameter.
 */
export interface SuperadminAnalyticsScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminAnalyticsScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_ANALYTICS_QUERY_KEYS = {
  all: ['superadmin_analytics', 'analytics'] as const,
  scoped: (scope?: SuperadminAnalyticsScope) =>
    [...SUPERADMIN_ANALYTICS_QUERY_KEYS.all, resolveScopeKey(scope)] as const,
  byRange: (timeRange: string, customStart: string, customEnd: string) =>
    ['superadmin_analytics', 'analytics', timeRange, customStart, customEnd] as const,
  scopedByRange: (
    scope: SuperadminAnalyticsScope | undefined,
    timeRange: string,
    customStart: string,
    customEnd: string,
  ) => [...SUPERADMIN_ANALYTICS_QUERY_KEYS.scoped(scope), timeRange, customStart, customEnd] as const,
} as const;
