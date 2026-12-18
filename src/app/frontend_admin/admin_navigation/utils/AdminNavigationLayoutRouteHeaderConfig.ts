// RESPONSIBILITY: Resolves page-specific title/subtitle metadata for every canonical Admin leaf route.
// DATA FLOW: usePathname -> longest-prefix canonical leaf match -> existing localized AdminRouteHeaders keys.
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';
import type { AdminRouteHeaderConfigValue } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutTypes';

const LEAVES = ADMIN_NAVIGATION_ROUTES.leaves;

const ADMIN_ROUTE_HEADERS: ReadonlyArray<{ prefix: string; config: AdminRouteHeaderConfigValue }> = [
  { prefix: LEAVES.dashboardOverview, config: { titleKey: 'route_admin_dashboard_title', subtitleKey: 'route_admin_dashboard_subtitle' } },
  { prefix: LEAVES.membersDirectory, config: { titleKey: 'route_admin_members_title', subtitleKey: 'route_admin_members_subtitle' } },
  { prefix: LEAVES.attendanceDashboard, config: { titleKey: 'route_admin_attendance_title', subtitleKey: 'route_admin_attendance_subtitle' } },
  { prefix: LEAVES.billingPlansCatalog, config: { titleKey: 'route_admin_plans_title', subtitleKey: 'route_admin_plans_subtitle' } },
  { prefix: LEAVES.salesOverview, config: { titleKey: 'route_admin_sales_title', subtitleKey: 'route_admin_sales_subtitle' } },
  { prefix: LEAVES.salesMembershipReport, config: { titleKey: 'route_admin_sales_title', subtitleKey: 'route_admin_sales_subtitle' } },
  { prefix: LEAVES.salesMemberships, config: { titleKey: 'route_admin_sales_title', subtitleKey: 'route_admin_sales_subtitle' } },
  { prefix: LEAVES.salesStoreSales, config: { titleKey: 'route_admin_sales_title', subtitleKey: 'route_admin_sales_subtitle' } },
  { prefix: LEAVES.billingCoupons, config: { titleKey: 'route_admin_coupons_title', subtitleKey: 'route_admin_coupons_subtitle' } },
  { prefix: LEAVES.financePayments, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeExpenses, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeSummary, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeBranchPnl, config: { titleKey: 'route_admin_finance_pnl_title', subtitleKey: 'route_admin_finance_pnl_subtitle' } },
  { prefix: LEAVES.financePlanRevenue, config: { titleKey: 'route_admin_plans_revenue_title', subtitleKey: 'route_admin_plans_revenue_subtitle' } },
  { prefix: LEAVES.financePayouts, config: { titleKey: 'route_admin_payouts_title', subtitleKey: 'route_admin_payouts_subtitle' } },
  { prefix: LEAVES.financePayroll, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeSalaryAdvances, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeStaffDues, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeStaffLedger, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financePnlReport, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financeRevenueReport, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.financePayrollReport, config: { titleKey: 'route_admin_finance_title', subtitleKey: 'route_admin_finance_subtitle' } },
  { prefix: LEAVES.salesPendingPayments, config: { titleKey: 'route_admin_sales_title', subtitleKey: 'route_admin_sales_subtitle' } },
  { prefix: LEAVES.billingSubscriptionInvoices, config: { titleKey: 'route_admin_subscriptions_title', subtitleKey: 'route_admin_subscriptions_subtitle' } },
  { prefix: LEAVES.billingSubscriptionPaymentMethods, config: { titleKey: 'route_admin_subscriptions_title', subtitleKey: 'route_admin_subscriptions_subtitle' } },
  { prefix: LEAVES.attendanceReports, config: { titleKey: 'route_admin_attendance_title', subtitleKey: 'route_admin_attendance_subtitle' } },
  { prefix: LEAVES.reportsCrossDomainOverview, config: { titleKey: 'route_admin_reports_title', subtitleKey: 'route_admin_reports_subtitle' } },
  { prefix: LEAVES.salesMembershipGrowthReport, config: { titleKey: 'route_admin_sales_title', subtitleKey: 'route_admin_sales_subtitle' } },
  { prefix: LEAVES.hrStaff, config: { titleKey: 'route_admin_hr_title', subtitleKey: 'route_admin_hr_subtitle' } },
  { prefix: LEAVES.hrPerformance, config: { titleKey: 'route_admin_hr_performance_title', subtitleKey: 'route_admin_hr_performance_subtitle' } },
  { prefix: LEAVES.gymsBranches, config: { titleKey: 'route_admin_branches_title', subtitleKey: 'route_admin_branches_subtitle' } },
  { prefix: LEAVES.gymsComparison, config: { titleKey: 'route_admin_gyms_comparison_title', subtitleKey: 'route_admin_gyms_comparison_subtitle' } },
  { prefix: LEAVES.communicationNotices, config: { titleKey: 'route_admin_announcements_title', subtitleKey: 'route_admin_announcements_subtitle' } },
  { prefix: LEAVES.communicationWhatsapp, config: { titleKey: 'route_admin_campaigns_title', subtitleKey: 'route_admin_campaigns_subtitle' } },
  { prefix: LEAVES.communicationNotifications, config: { titleKey: 'route_admin_notifications_title', subtitleKey: 'route_admin_notifications_subtitle' } },
  { prefix: LEAVES.securityPermissions, config: { titleKey: 'route_admin_permissions_title', subtitleKey: 'route_admin_permissions_subtitle' } },
  { prefix: LEAVES.membersBlacklist, config: { titleKey: 'route_admin_blacklist_title', subtitleKey: 'route_admin_blacklist_subtitle' } },
  { prefix: LEAVES.gymsHealthAlerts, config: { titleKey: 'route_admin_gym_health_alerts_title', subtitleKey: 'route_admin_gym_health_alerts_subtitle' } },
  { prefix: LEAVES.securityAuditLogs, config: { titleKey: 'route_admin_audit_logs_title', subtitleKey: 'route_admin_audit_logs_subtitle' } },
  { prefix: LEAVES.billingSubscriptionsOverview, config: { titleKey: 'route_admin_subscriptions_title', subtitleKey: 'route_admin_subscriptions_subtitle' } },
  { prefix: LEAVES.billingSubscriptionPlans, config: { titleKey: 'route_admin_subscriptions_title', subtitleKey: 'route_admin_subscriptions_subtitle' } },
  { prefix: LEAVES.billingUsageAnalytics, config: { titleKey: 'route_admin_usage_title', subtitleKey: 'route_admin_usage_subtitle' } },
  { prefix: LEAVES.dataExportRequests, config: { titleKey: 'route_admin_data_export_title', subtitleKey: 'route_admin_data_export_subtitle' } },
  { prefix: LEAVES.settingsManagement, config: { titleKey: 'route_admin_settings_title', subtitleKey: 'route_admin_settings_subtitle' } },
  { prefix: ADMIN_NAVIGATION_ROUTES.profile, config: { titleKey: 'route_admin_profile_title', subtitleKey: 'route_admin_profile_subtitle' } },
];

/** Maps the most-specific canonical leaf URL to its existing translated persistent-header copy. */
export function AdminNavigationLayoutRouteHeaderConfig(pathname: string): AdminRouteHeaderConfigValue {
  const match = [...ADMIN_ROUTE_HEADERS].sort((left, right) => right.prefix.length - left.prefix.length)
    .find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return match?.config ?? { titleKey: 'route_default_title', subtitleKey: 'route_default_subtitle' };
}
