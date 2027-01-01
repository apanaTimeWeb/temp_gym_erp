// RESPONSIBILITY: Centralizes internal routes and 1:1 owned API endpoints for attendance_reports (Rule 11).
// DATA FLOW: leaf UI/APIs → admin_attendance_reports.url_config.ts → canonical routes & 1:1 owned backend URLs.

export const ADMIN_ATTENDANCE_REPORTS_ROUTES = {
  ROOT: '/frontend_admin/admin_attendance/attendance_reports',
  DOMAIN_BASE: '/frontend_admin/admin_attendance',
  DASHBOARD: '/frontend_admin/admin_dashboard/dashboard_overview',
  GYMS_BRANCHES_DIRECTORY: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}`,
} as const;

export const ADMIN_ATTENDANCE_REPORTS_API = {
  ATTENDANCE: '/api/v1/admin/reports/attendance',
  BRANCH_REFERENCES: '/api/v1/admin/reports/attendance/branch-references',
  EXPORT: '/api/v1/admin/data-export/requests',
} as const;
