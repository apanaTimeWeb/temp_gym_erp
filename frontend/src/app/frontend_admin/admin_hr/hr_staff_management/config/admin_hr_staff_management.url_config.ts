// RESPONSIBILITY: Centralizes the HR staff route and verified staff API endpoint literals.
// DATA FLOW: Staff views/hooks → canonical staff URL constants → internal routes or backend API.

/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminHrStaffManagementPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_HR_STAFF_MANAGEMENT_ROUTES = {
  root: '/frontend_admin/admin_hr/hr_staff_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  salaryAdvanceSearch: (name: string) =>
    `/frontend_admin/admin_finance/finance_salary_advance_management?search=${encodeURIComponent(name)}`,
  staffLedgerSearch: (name: string) =>
    `/frontend_admin/admin_finance/finance_staff_ledger_management?search=${encodeURIComponent(name)}`,
  branchDirectorySearch: (query: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(query)}`,
} as const;

export const ADMIN_HR_STAFF_MANAGEMENT_API = {
  branchReference: '/api/v1/admin/branches/fetchBranches',
  staffBase: '/api/v1/admin/hr/staff',
  staffGetOne: (id: string) => `/api/v1/admin/hr/staff/${encodeAdminHrStaffManagementPathSegment(id)}`,
  staffUpdate: (id: string) => `/api/v1/admin/hr/staff/${encodeAdminHrStaffManagementPathSegment(id)}`,
  staffDelete: (id: string) => `/api/v1/admin/hr/staff/${encodeAdminHrStaffManagementPathSegment(id)}`,
  bulkDeactivate: '/api/v1/admin/hr/staff/bulk-deactivate',
  leavesList: '/api/v1/admin/hr/staff/leaves',
  leaveDecision: (id: string) => `/api/v1/admin/hr/staff/leaves/${encodeAdminHrStaffManagementPathSegment(id)}`,
} as const;
