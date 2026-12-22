import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';
import type {
  AdminReportsCrossDomainOverviewLink,
  AdminReportsOverviewChartTab,
} from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

/** Catalog links only; each linked feature keeps its own state, APIs, and permissions. */
export const ADMIN_REPORTS_CATALOG_LINKS: readonly AdminReportsCrossDomainOverviewLink[] = [
  { id: 'attendance', href: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.attendance, titleKey: 'admin_navigation.AdminNavigation.reportsCatalog.attendanceTitle', descriptionKey: 'admin_navigation.AdminNavigation.reportsCatalog.attendanceDescription' },
  { id: 'sales-membership-growth', href: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.salesMembershipGrowth, titleKey: 'admin_navigation.AdminNavigation.reportsCatalog.salesGrowthTitle', descriptionKey: 'admin_navigation.AdminNavigation.reportsCatalog.salesGrowthDescription' },
  { id: 'sales-membership', href: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.salesMembership, titleKey: 'admin_navigation.AdminNavigation.reportsCatalog.salesTitle', descriptionKey: 'admin_navigation.AdminNavigation.reportsCatalog.salesDescription' },
  { id: 'finance-profit-loss', href: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.financeProfitLoss, titleKey: 'admin_navigation.AdminNavigation.reportsCatalog.financeProfitLossTitle', descriptionKey: 'admin_navigation.AdminNavigation.reportsCatalog.financeProfitLossDescription' },
  { id: 'finance-revenue', href: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.financeRevenue, titleKey: 'admin_navigation.AdminNavigation.reportsCatalog.financeRevenueTitle', descriptionKey: 'admin_navigation.AdminNavigation.reportsCatalog.financeRevenueDescription' },
  { id: 'finance-payroll', href: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.financePayroll, titleKey: 'admin_navigation.AdminNavigation.reportsCatalog.financePayrollTitle', descriptionKey: 'admin_navigation.AdminNavigation.reportsCatalog.financePayrollDescription' },
] as const;

export const ADMIN_REPORTS_CHART_TABS: ReadonlyArray<{
  readonly id: AdminReportsOverviewChartTab;
  readonly labelKey: string;
}> = [
  { id: 'financial', labelKey: 'reports_cross_domain_overview.chartTabs.financial' },
  { id: 'attendance', labelKey: 'reports_cross_domain_overview.chartTabs.attendance' },
  { id: 'growth', labelKey: 'reports_cross_domain_overview.chartTabs.growth' },
] as const;

export const ADMIN_REPORTS_OVERVIEW_TOAST_ID = 'admin_reports_cross_domain_overview-fetch-error' as const;
