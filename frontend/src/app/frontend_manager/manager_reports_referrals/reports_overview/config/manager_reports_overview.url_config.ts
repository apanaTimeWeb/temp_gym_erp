// RESPONSIBILITY: Owns every route path used by the Manager reports module.
/**
 * @description Canonical Manager reports URL/path registry. All URL literals are declared once as named constants and composed into the two canonical typed contracts below.
 * @dependencies Only module routing/API contract consumers; no business logic.
 * @edge-case Dynamic resource paths preserve the supplied identifier/query string exactly.
 */
const MANAGER_REPORTS_OVERVIEW_PAGES_LIST_URL = '/frontend_manager/manager_reports_referrals/reports_overview';
const MANAGER_REPORTS_OVERVIEW_BACKEND_API_BASE_URL = '/api/v1/manager/reports';
const MANAGER_REPORTS_OVERVIEW_BACKEND_API_SUMMARY_URL = '/api/v1/manager/reports/summary';
const MANAGER_REPORTS_OVERVIEW_BACKEND_API_EXPORT_URL = '/api/v1/manager/reports/export';

export const MANAGER_REPORTS_OVERVIEW_ROUTES = {
  PAGES: {
    LIST: MANAGER_REPORTS_OVERVIEW_PAGES_LIST_URL,
  },
  LINKS: {
    SALES_OVERVIEW: '/frontend_manager/manager_sales_billing/sales_overview',
    EXPENSE_REGISTER: '/frontend_manager/manager_finance_expenses/expense_register_and_reporting',
    MEMBERS_DIRECTORY: '/frontend_manager/manager_members/members_directory',
    ATTENDANCE_TRACKING: '/frontend_manager/manager_attendance/attendance_tracking',
    CHURN_RECOVERY: '/frontend_manager/manager_communications/communications_churn_recovery',
    FINANCE_SUMMARY: '/frontend_manager/manager_finance_expenses/finance_payments_and_summary',
    STAFF_DIRECTORY: '/frontend_manager/manager_staff_hr/staff_directory',
  },
  PATHS: { ROOT_COMPATIBILITY: '/frontend_manager/manager_reports_referrals' as const, LEAF: '/frontend_manager/manager_reports_referrals/reports_overview' as const }
} as const;

export const MANAGER_REPORTS_OVERVIEW_API = {
  BASE: MANAGER_REPORTS_OVERVIEW_BACKEND_API_BASE_URL,
  SUMMARY: MANAGER_REPORTS_OVERVIEW_BACKEND_API_SUMMARY_URL,
  EXPORT: MANAGER_REPORTS_OVERVIEW_BACKEND_API_EXPORT_URL,
} as const;
