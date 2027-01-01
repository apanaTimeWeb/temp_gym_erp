/**
 * Canonical module-owned URL configuration.
 * Each route/endpoint group has a descriptive, module-prefixed export.
 * Cross-leaf imports are forbidden, including sibling URL-config imports. Role navigation owns its separate public destination registry and duplicates only verified navigation href values; feature route/API contracts remain leaf-local.
 */

export const SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES = {
          MAIN: "/frontend_superadmin/superadmin_dashboard/dashboard_overview",
          GYMS: "/frontend_superadmin/superadmin_gyms",
          GYMS_DIRECTORY: "/frontend_superadmin/superadmin_gyms/gyms_directory",
          GYM_DETAIL: (id: string) => `/frontend_superadmin/superadmin_gyms/gyms_detail/${encodeURIComponent(id)}`,
          BILLING_INVOICES: "/frontend_superadmin/superadmin_billing/billing_invoices_management",
          ANALYTICS_DASHBOARD: "/frontend_superadmin/superadmin_analytics/analytics_dashboard",
          ANALYTICS_REPORTS_HEALTH: "/frontend_superadmin/superadmin_analytics/analytics_reports_health",
      } as const;

export const SUPERADMIN_DASHBOARD_OVERVIEW_API = { BASE: '/api/v1/superadmin/dashboard', METRICS: '/api/v1/superadmin/dashboard/metrics' } as const;
