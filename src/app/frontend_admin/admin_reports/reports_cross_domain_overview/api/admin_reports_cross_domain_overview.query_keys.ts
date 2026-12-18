export const ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS = {
  all: ['admin_reports_cross_domain_overview'] as const,
  overview: (scope: unknown) =>
    [...ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS.all, 'overview', scope] as const,
} as const;
