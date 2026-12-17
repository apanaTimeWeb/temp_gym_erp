/**
 * Canonical query-key registry for Tenant Health reports server state.
 */
export const SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS = {
  all: ['superadmin_analytics', 'analytics_reports_health'] as const,
  list: (params: Readonly<Record<string, string>>) =>
    ['superadmin_analytics', 'analytics_reports_health', params] as const,
} as const;
