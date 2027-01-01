/** Canonical routes and strictly 1:1 backend endpoints owned by analytics_reports_cancellations. */
export const SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations',
  REPORTS_CENTER: '/frontend_superadmin/superadmin_analytics/analytics_reports_center',
  GYMS_DIRECTORY: '/frontend_superadmin/superadmin_gyms/gyms_directory',
  BILLING_PLANS: '/frontend_superadmin/superadmin_billing/billing_plans_management',
} as const;

export const SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API = {
  CANCELLATIONS: '/api/v1/superadmin/reports/cancellations',
} as const;
