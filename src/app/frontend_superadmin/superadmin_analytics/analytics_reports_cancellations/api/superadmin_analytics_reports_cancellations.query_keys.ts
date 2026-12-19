/**
 * @description Canonical TanStack Query key registry strictly scoped to analytics_reports_cancellations.
 * @invariant Query keys include tenant/actor scope and normalized URL filter params.
 */
export interface SuperadminAnalyticsReportsCancellationsScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminAnalyticsReportsCancellationsScopeKey(
  scope?: SuperadminAnalyticsReportsCancellationsScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS = {
  all: ['superadmin_analytics_reports_cancellations', 'cancellations'] as const,
  scoped: (scope?: SuperadminAnalyticsReportsCancellationsScope | string | null) =>
    [
      ...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.all,
      buildSuperadminAnalyticsReportsCancellationsScopeKey(scope),
    ] as const,
  lists: () => [...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.all, 'list'] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.lists(), queryParams] as const,
  scopedList: (
    scope: SuperadminAnalyticsReportsCancellationsScope | string | null | undefined,
    queryParams: Readonly<Record<string, string>>,
  ) =>
    [
      ...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.scoped(scope),
      'list',
      queryParams,
    ] as const,
} as const;
