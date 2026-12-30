// RESPONSIBILITY: Centralizes route and endpoint constants for data_export_requests; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_data_export_requests.url_config.ts → internal route constants or backend API URLs.

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_DATA_EXPORT_ROUTES = {
  root: '/frontend_admin/admin_data_export/data_export_requests',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_DATA_EXPORT_API = {
  requests: '/api/v1/admin/data-export/requests',
  branches: '/api/v1/admin/data-export/branches',
} as const;
