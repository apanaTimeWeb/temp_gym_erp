/**
 * @description Canonical TanStack Query key registry for the Superadmin Dashboard feature.
 * @invariant Query identity preserves tenant/user scope and selected date range in server-state keys.
 */
export interface DashboardQueryTenantScope {
  tenantId?: string;
  branchId?: string | null;
  userId?: string;
}

export const SUPERADMIN_DASHBOARD_QUERY_KEYS = {
  all: ['superadmin_dashboard', 'dashboard'] as const,
  scopedAll: (scope?: DashboardQueryTenantScope) =>
    [
      'superadmin_dashboard',
      'dashboard',
      scope?.tenantId ?? 'platform',
      scope?.branchId ?? 'all',
      scope?.userId ?? 'anon',
    ] as const,
  byRange: (timeRange: string, startDate: string, endDate: string, scope?: DashboardQueryTenantScope) =>
    scope
      ? ([...SUPERADMIN_DASHBOARD_QUERY_KEYS.scopedAll(scope), timeRange, startDate, endDate] as const)
      : (['superadmin_dashboard', 'dashboard', timeRange, startDate, endDate] as const),
  businessOverview: ['superadmin_dashboard', 'dashboard_business_overview'] as const,
} as const;
