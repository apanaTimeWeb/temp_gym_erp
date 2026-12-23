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
  BASE: '/superadmin/reports',
  REVENUE: '/superadmin/reports/revenue',
  CANCELLATIONS_SUMMARY: '/superadmin/reports/cancellations',
  HEALTH_SUMMARY: '/superadmin/reports/health',
  EXPORT: '/superadmin/export-data',
} as const;
