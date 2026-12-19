/**
 * Canonical actor/tenant-scoped query-key registry for Tenant Health reports server state.
 */
export interface SuperadminAnalyticsReportsHealthScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminAnalyticsReportsHealthScopeKey(
  scope?: SuperadminAnalyticsReportsHealthScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS = {
  all: ['superadmin_analytics', 'analytics_reports_health'] as const,
  scoped: (scope?: SuperadminAnalyticsReportsHealthScope | string | null) =>
    [
      ...SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS.all,
      buildSuperadminAnalyticsReportsHealthScopeKey(scope),
    ] as const,
  list: (params: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS.all, params] as const,
  scopedList: (
    scope: SuperadminAnalyticsReportsHealthScope | string | null | undefined,
    params: Readonly<Record<string, string>>,
  ) =>
    [
      ...SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS.scoped(scope),
      'list',
      params,
    ] as const,
} as const;
