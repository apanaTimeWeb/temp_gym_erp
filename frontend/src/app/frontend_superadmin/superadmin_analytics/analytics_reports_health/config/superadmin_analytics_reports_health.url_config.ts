/**
 * Owns browser route paths and 1:1 backend endpoint contracts for analytics_reports_health.
 */
export const SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_analytics/analytics_reports_health',
  REPORTS_CENTER: '/frontend_superadmin/superadmin_analytics/analytics_reports_center',
} as const;

export const SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API = {
  REPORT: '/api/v1/superadmin/reports/health',
} as const;
