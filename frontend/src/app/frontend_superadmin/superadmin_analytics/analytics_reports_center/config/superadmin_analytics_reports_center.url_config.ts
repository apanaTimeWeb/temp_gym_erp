/**
 * Owns browser route paths and backend endpoint contracts for analytics_reports_center.
 */
export const SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_analytics/analytics_reports_center',
  CANCELLATIONS: '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations',
  HEALTH: '/frontend_superadmin/superadmin_analytics/analytics_reports_health',
  REPORT: (tab: 'health' | 'cancellations') =>
    `/frontend_superadmin/superadmin_analytics/analytics_reports_${tab}` as const,
} as const;

export const SUPERADMIN_ANALYTICS_REPORTS_CENTER_API = {
  BASE: '/api/v1/superadmin/reports',
  REVENUE: '/api/v1/superadmin/reports/revenue',
  CANCELLATIONS_SUMMARY: '/api/v1/superadmin/reports/cancellations',
  HEALTH_SUMMARY: '/api/v1/superadmin/reports/health',
  EXPORT: '/api/v1/superadmin/export-data',
} as const;
