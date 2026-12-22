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
  branchReference: '/admin/branches/fetchBranches',
  staffBase: '/admin/hr/staff',
  staffGetOne: (id: string) => `/admin/hr/staff/${encodeAdminHrStaffManagementPathSegment(id)}`,
  staffUpdate: (id: string) => `/admin/hr/staff/${encodeAdminHrStaffManagementPathSegment(id)}`,
  staffDelete: (id: string) => `/admin/hr/staff/${encodeAdminHrStaffManagementPathSegment(id)}`,
  bulkDeactivate: '/admin/hr/staff/bulk-deactivate',
} as const;
