// RESPONSIBILITY: Centralizes route and endpoint constants for branches_directory; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_gyms_branches_directory.url_config.ts → internal route constants or existing backend API URLs.

// admin_branches_url_config.ts
// Owned by: frontend_admin/admin_branches feature module
// URL strings only; no business logic and no hardcoded URLs in callers.
//
// ─── Internal Navigation Routes ────────────────────────────────────────────
/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminGymsBranchesDirectoryPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES = {
  root: '/frontend_admin/admin_gyms/gyms_branches_directory' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  healthAlerts: '/frontend_admin/admin_gyms/gyms_health_alerts_monitoring' as const,
  comparison: '/frontend_admin/admin_gyms/gyms_comparison' as const,
  financePayments: '/frontend_admin/admin_finance/finance_payments' as const,
  financeExpenses: '/frontend_admin/admin_finance/finance_expenses' as const,
  hrStaffManagement: '/frontend_admin/admin_hr/hr_staff_management' as const,
  membersDirectory: '/frontend_admin/admin_members/members_directory' as const,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_GYMS_BRANCHES_DIRECTORY_API = {
  base: '/api/v1/admin/branches/fetchBranches' as const,
  create: '/api/v1/admin/branches' as const,
  detail: (branchId: string) => `/api/v1/admin/branches/${encodeAdminGymsBranchesDirectoryPathSegment(branchId)}` as const,
  update: (branchId: string) => `/api/v1/admin/branches/${encodeAdminGymsBranchesDirectoryPathSegment(branchId)}` as const,
  updateStatus: (branchId: string) => `/api/v1/admin/branches/${encodeAdminGymsBranchesDirectoryPathSegment(branchId)}/status` as const,
  detailPattern: '/api/v1/admin/branches/:branchId' as const,
  statusPattern: '/api/v1/admin/branches/:branchId/status' as const,
  equipment: '/api/v1/admin/branches/equipment' as const,
  equipmentById: (id: string) => `/api/v1/admin/branches/equipment/${encodeAdminGymsBranchesDirectoryPathSegment(id)}` as const,
} as const;
