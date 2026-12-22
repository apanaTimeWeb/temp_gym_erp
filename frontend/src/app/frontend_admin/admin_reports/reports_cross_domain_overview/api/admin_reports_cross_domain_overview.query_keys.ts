// RESPONSIBILITY: Canonical tenant-scoped TanStack Query keys for reports_cross_domain_overview.
// DATA FLOW: usePermissions scope → ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS → isolated cache entries.

export interface AdminReportsOverviewTenantScope {
  tenantId?: string;
  branchId?: string;
  role?: string;
  userId?: string;
}

export const ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS = {
  all: ['admin_reports_cross_domain_overview'] as const,
  overview: (scope: AdminReportsOverviewTenantScope) =>
    [
      ...ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS.all,
      'overview',
      {
        tenantId: scope.tenantId ?? 'anonymous',
        branchId: scope.branchId ?? 'all',
        role: scope.role ?? 'guest',
        userId: scope.userId ?? 'anonymous',
      },
    ] as const,
} as const;
