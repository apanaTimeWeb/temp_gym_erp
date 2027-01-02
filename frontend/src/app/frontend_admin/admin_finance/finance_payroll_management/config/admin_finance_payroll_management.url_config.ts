// RESPONSIBILITY: Declares verified routes and API endpoints strictly owned by finance_payroll_management.
// DATA FLOW: feature route/API client → this local URL contract → canonical internal route or owning backend endpoint

function encodeFinancePayrollManagementPathSegment(id: string): string {
  if (id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_FINANCE_PAYROLL_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_payroll_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  staffDirectory: '/frontend_admin/admin_hr/hr_staff_management',
  staffLedger: '/frontend_admin/admin_finance/finance_staff_ledger_management',
  staffDues: '/frontend_admin/admin_finance/finance_staff_dues_management',
  salaryAdvance: '/frontend_admin/admin_finance/finance_salary_advance_management',
} as const;

export const ADMIN_FINANCE_PAYROLL_API = {
  staffBase: '/api/v1/admin/hr/staff',
  staffUpdate: (id: string) => `/api/v1/admin/hr/staff/${encodeFinancePayrollManagementPathSegment(id)}`,
  payrollsBase: '/api/v1/admin/hr/payrolls',
  payrollCalculate: '/api/v1/admin/hr/payrolls/calculate',
  payrollUpdate: (id: string) => `/api/v1/admin/hr/payrolls/${encodeFinancePayrollManagementPathSegment(id)}`,
  payrollReverse: (id: string) => `/api/v1/admin/hr/payrolls/${encodeFinancePayrollManagementPathSegment(id)}/reverse`,
  summary: '/api/v1/admin/hr/summary',
} as const;
