// RESPONSIBILITY: Owns Admin shell primary sidebar groups, command-palette secondary items, and report route classifiers.
import { LayoutDashboard, Users, CalendarCheck, ShoppingCart, CreditCard, IndianRupee, Building2, MessageSquare, ShieldCheck, FileBarChart, Download } from 'lucide-react';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';
import type { AdminCommandPaletteItem } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutCommandPaletteItemTypes';

export const ADMIN_DOMAIN_ROOT_ROUTES = ADMIN_NAVIGATION_ROUTES.domainRoots;

export const ADMIN_NAV_GROUPS = [
  { groupKey: 'overview', items: [{ href: ADMIN_NAVIGATION_ROUTES.domainRoots.dashboard, labelKey: 'dashboard', icon: LayoutDashboard }] },
  {
    groupKey: 'operations',
    items: [
      { href: ADMIN_NAVIGATION_ROUTES.domainRoots.members, labelKey: 'members', icon: Users },
      { href: ADMIN_NAVIGATION_ROUTES.domainRoots.attendance, labelKey: 'attendance', icon: CalendarCheck },
      { href: ADMIN_NAVIGATION_ROUTES.domainRoots.sales, labelKey: 'sales', icon: ShoppingCart },
      { href: ADMIN_NAVIGATION_ROUTES.domainRoots.gyms, labelKey: 'gyms', icon: Building2 },
    ],
  },
  {
    groupKey: 'financeBilling',
    items: [
      { href: ADMIN_NAVIGATION_ROUTES.domainRoots.billing, labelKey: 'billing', icon: CreditCard },
      { href: ADMIN_NAVIGATION_ROUTES.domainRoots.finance, labelKey: 'finance', icon: IndianRupee },
    ],
  },
  { groupKey: 'people', items: [{ href: ADMIN_NAVIGATION_ROUTES.domainRoots.hr, labelKey: 'hr', icon: Users }] },
  { groupKey: 'communication', items: [{ href: ADMIN_NAVIGATION_ROUTES.domainRoots.communication, labelKey: 'communication', icon: MessageSquare }] },
  { groupKey: 'accessControl', items: [{ href: ADMIN_NAVIGATION_ROUTES.domainRoots.security, labelKey: 'security', icon: ShieldCheck }] },
  { groupKey: 'insights', items: [{ href: ADMIN_NAVIGATION_ROUTES.domainRoots.reports, labelKey: 'reports', icon: FileBarChart }] },
  { groupKey: 'system', items: [{ href: ADMIN_NAVIGATION_ROUTES.domainRoots.dataExport, labelKey: 'dataExport', icon: Download }] },
] as const;

export const ADMIN_REPORT_ROUTE_PREFIXES = [
  ADMIN_NAVIGATION_ROUTES.leaves.attendanceReports,
  ADMIN_NAVIGATION_ROUTES.leaves.salesMembershipReport,
  ADMIN_NAVIGATION_ROUTES.leaves.salesMembershipGrowthReport,
  ADMIN_NAVIGATION_ROUTES.leaves.financePnlReport,
  ADMIN_NAVIGATION_ROUTES.leaves.financeRevenueReport,
  ADMIN_NAVIGATION_ROUTES.leaves.financePayrollReport,
] as const;

export const ADMIN_REPORT_NAV_ITEMS = [
  { href: ADMIN_NAVIGATION_ROUTES.leaves.reportsCrossDomainOverview, labelKey: 'admin_navigation.AdminNavigation.salesTabs.overview' },
  { href: ADMIN_NAVIGATION_ROUTES.leaves.attendanceReports, labelKey: 'admin_navigation.AdminNavigation.attendanceTabs.reports' },
  { href: ADMIN_NAVIGATION_ROUTES.leaves.salesMembershipReport, labelKey: 'admin_navigation.AdminNavigation.salesTabs.membershipReport' },
  { href: ADMIN_NAVIGATION_ROUTES.leaves.salesMembershipGrowthReport, labelKey: 'admin_navigation.AdminNavigation.salesTabs.membershipGrowthReport' },
  { href: ADMIN_NAVIGATION_ROUTES.leaves.financePnlReport, labelKey: 'admin_navigation.AdminNavigation.financeTabs.pnlReport' },
  { href: ADMIN_NAVIGATION_ROUTES.leaves.financeRevenueReport, labelKey: 'admin_navigation.AdminNavigation.financeTabs.revenueReport' },
  { href: ADMIN_NAVIGATION_ROUTES.leaves.financePayrollReport, labelKey: 'admin_navigation.AdminNavigation.financeTabs.payrollReport' },
] as const;

export const ADMIN_COMMAND_PALETTE_LEAF_ITEMS: readonly AdminCommandPaletteItem[] = [
  { groupKey: 'operations', labelKey: 'membersDirectory', labelTranslationKey: 'admin_navigation.AdminNavigation.membersTabs.directory', href: ADMIN_NAVIGATION_ROUTES.leaves.membersDirectory },
  { groupKey: 'operations', labelKey: 'membersBlacklist', labelTranslationKey: 'admin_navigation.AdminNavigation.membersTabs.blacklist', href: ADMIN_NAVIGATION_ROUTES.leaves.membersBlacklist },
  { groupKey: 'operations', labelKey: 'attendanceDashboard', labelTranslationKey: 'admin_navigation.AdminNavigation.attendanceTabs.dashboard', href: ADMIN_NAVIGATION_ROUTES.leaves.attendanceDashboard },
  { groupKey: 'operations', labelKey: 'salesOverview', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.overview', href: ADMIN_NAVIGATION_ROUTES.leaves.salesOverview },
  { groupKey: 'operations', labelKey: 'salesMemberships', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.allMemberships', href: ADMIN_NAVIGATION_ROUTES.leaves.salesMemberships },
  { groupKey: 'operations', labelKey: 'salesStoreSales', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.storeSales', href: ADMIN_NAVIGATION_ROUTES.leaves.salesStoreSales },
  { groupKey: 'operations', labelKey: 'salesPendingPayments', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.pendingPayments', href: ADMIN_NAVIGATION_ROUTES.leaves.salesPendingPayments },
  { groupKey: 'operations', labelKey: 'gymsBranches', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_branches_title', href: ADMIN_NAVIGATION_ROUTES.leaves.gymsBranches },
  { groupKey: 'operations', labelKey: 'gymsComparison', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_gyms_comparison_title', href: ADMIN_NAVIGATION_ROUTES.leaves.gymsComparison },
  { groupKey: 'operations', labelKey: 'gymsHealthAlerts', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_gym_health_alerts_title', href: ADMIN_NAVIGATION_ROUTES.leaves.gymsHealthAlerts },
  { groupKey: 'financeBilling', labelKey: 'billingPlansCatalog', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.plansCatalog', href: ADMIN_NAVIGATION_ROUTES.leaves.billingPlansCatalog },
  { groupKey: 'financeBilling', labelKey: 'billingCoupons', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.coupons', href: ADMIN_NAVIGATION_ROUTES.leaves.billingCoupons },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionsOverview', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionsOverview', href: ADMIN_NAVIGATION_ROUTES.leaves.billingSubscriptionsOverview },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionPlans', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionPlans', href: ADMIN_NAVIGATION_ROUTES.leaves.billingSubscriptionPlans },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionInvoices', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionInvoices', href: ADMIN_NAVIGATION_ROUTES.leaves.billingSubscriptionInvoices },
  { groupKey: 'financeBilling', labelKey: 'billingSubscriptionPaymentMethods', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.subscriptionPaymentMethods', href: ADMIN_NAVIGATION_ROUTES.leaves.billingSubscriptionPaymentMethods },
  { groupKey: 'financeBilling', labelKey: 'billingUsageAnalytics', labelTranslationKey: 'admin_navigation.AdminNavigation.billingTabs.usageAnalytics', href: ADMIN_NAVIGATION_ROUTES.leaves.billingUsageAnalytics },
  { groupKey: 'financeBilling', labelKey: 'financePayments', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payments', href: ADMIN_NAVIGATION_ROUTES.leaves.financePayments },
  { groupKey: 'financeBilling', labelKey: 'financeExpenses', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.expenses', href: ADMIN_NAVIGATION_ROUTES.leaves.financeExpenses },
  { groupKey: 'financeBilling', labelKey: 'financeSummary', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.summary', href: ADMIN_NAVIGATION_ROUTES.leaves.financeSummary },
  { groupKey: 'financeBilling', labelKey: 'financePayouts', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payouts', href: ADMIN_NAVIGATION_ROUTES.leaves.financePayouts },
  { groupKey: 'financeBilling', labelKey: 'financePayroll', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payroll', href: ADMIN_NAVIGATION_ROUTES.leaves.financePayroll },
  { groupKey: 'financeBilling', labelKey: 'financeSalaryAdvances', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.salaryAdvances', href: ADMIN_NAVIGATION_ROUTES.leaves.financeSalaryAdvances },
  { groupKey: 'financeBilling', labelKey: 'financeStaffDues', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.staffDues', href: ADMIN_NAVIGATION_ROUTES.leaves.financeStaffDues },
  { groupKey: 'financeBilling', labelKey: 'financeStaffLedger', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.staffLedger', href: ADMIN_NAVIGATION_ROUTES.leaves.financeStaffLedger },
  { groupKey: 'financeBilling', labelKey: 'financeBranchPnl', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.branchPnl', href: ADMIN_NAVIGATION_ROUTES.leaves.financeBranchPnl },
  { groupKey: 'financeBilling', labelKey: 'financePlanRevenue', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.planRevenue', href: ADMIN_NAVIGATION_ROUTES.leaves.financePlanRevenue },
  { groupKey: 'insights', labelKey: 'attendanceReports', labelTranslationKey: 'admin_navigation.AdminNavigation.attendanceTabs.reports', href: ADMIN_NAVIGATION_ROUTES.leaves.attendanceReports },
  { groupKey: 'insights', labelKey: 'salesMembershipReport', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.membershipReport', href: ADMIN_NAVIGATION_ROUTES.leaves.salesMembershipReport },
  { groupKey: 'insights', labelKey: 'salesMembershipGrowth', labelTranslationKey: 'admin_navigation.AdminNavigation.salesTabs.membershipGrowthReport', href: ADMIN_NAVIGATION_ROUTES.leaves.salesMembershipGrowthReport },
  { groupKey: 'insights', labelKey: 'financePnlReport', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.pnlReport', href: ADMIN_NAVIGATION_ROUTES.leaves.financePnlReport },
  { groupKey: 'insights', labelKey: 'financeRevenueReport', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.revenueReport', href: ADMIN_NAVIGATION_ROUTES.leaves.financeRevenueReport },
  { groupKey: 'insights', labelKey: 'financePayrollReport', labelTranslationKey: 'admin_navigation.AdminNavigation.financeTabs.payrollReport', href: ADMIN_NAVIGATION_ROUTES.leaves.financePayrollReport },
  { groupKey: 'people', labelKey: 'hrStaff', labelTranslationKey: 'admin_navigation.AdminNavigation.hrTabs.staff', href: ADMIN_NAVIGATION_ROUTES.leaves.hrStaff },
  { groupKey: 'people', labelKey: 'hrPerformance', labelTranslationKey: 'admin_navigation.AdminNavigation.hrTabs.performance', href: ADMIN_NAVIGATION_ROUTES.leaves.hrPerformance },
  { groupKey: 'communication', labelKey: 'communicationNotices', labelTranslationKey: 'admin_navigation.AdminNavigation.communicationTabs.notices', href: ADMIN_NAVIGATION_ROUTES.leaves.communicationNotices },
  { groupKey: 'communication', labelKey: 'communicationWhatsapp', labelTranslationKey: 'admin_navigation.AdminNavigation.communicationTabs.whatsappCampaigns', href: ADMIN_NAVIGATION_ROUTES.leaves.communicationWhatsapp },
  { groupKey: 'communication', labelKey: 'communicationNotifications', labelTranslationKey: 'admin_navigation.AdminNavigation.communicationTabs.notifications', href: ADMIN_NAVIGATION_ROUTES.leaves.communicationNotifications },
  { groupKey: 'accessControl', labelKey: 'securityPermissions', labelTranslationKey: 'admin_navigation.AdminNavigation.securityTabs.permissions', href: ADMIN_NAVIGATION_ROUTES.leaves.securityPermissions },
  { groupKey: 'accessControl', labelKey: 'securityAuditLogs', labelTranslationKey: 'admin_navigation.AdminNavigation.securityTabs.auditLogs', href: ADMIN_NAVIGATION_ROUTES.leaves.securityAuditLogs },
  { groupKey: 'system', labelKey: 'adminProfile', labelTranslationKey: 'admin_navigation.AdminRouteHeaders.route_admin_profile_title', href: ADMIN_NAVIGATION_ROUTES.leaves.profileOverview },
];

export function isAdminReportPathname(pathname: string): boolean {
  return ADMIN_REPORT_ROUTE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
