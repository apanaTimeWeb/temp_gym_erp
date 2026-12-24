// RESPONSIBILITY: Centralizes route and 1:1 owned API endpoint constants for attendance_dashboard.
// DATA FLOW: leaf components/hooks/APIs → admin_attendance_dashboard.url_config.ts → canonical routes & backend URLs.

export const ADMIN_ATTENDANCE_DASHBOARD_ROUTES = {
  ROOT: '/frontend_admin/admin_attendance/attendance_dashboard',
  DASHBOARD: '/frontend_admin/admin_dashboard/dashboard_overview',
  MEMBERS_DIRECTORY: (search: string) =>
    `/frontend_admin/admin_members/members_directory?search=${encodeURIComponent(search)}`,
  GYMS_BRANCHES_DIRECTORY: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}`,
  BILLING_PLANS_CATALOG: (search: string) =>
    `/frontend_admin/admin_billing/billing_plans_catalog?search=${encodeURIComponent(search)}`,
  HR_STAFF_MANAGEMENT: (search: string) =>
    `/frontend_admin/admin_hr/hr_staff_management?search=${encodeURIComponent(search)}`,
} as const;

export const ADMIN_ATTENDANCE_DASHBOARD_API = {
  RECORDS: '/api/v1/admin/attendance/records',
  SUMMARY: '/api/v1/admin/attendance/summary',
  TREND: '/api/v1/admin/attendance/trend',
  BRANCH_REFERENCES: '/api/v1/admin/attendance/branch-references',
  STAFF_RECORDS: '/api/v1/admin/attendance/staff-records',
  STAFF_RECORD_BY_ID: (id: string) => `/api/v1/admin/attendance/staff-records/${encodeURIComponent(id)}`,
  STAFF_OPTIONS: '/api/v1/admin/attendance/staff-options',
} as const;
