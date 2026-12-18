"use client";
// Domain shell only: exposes non-report finance submodules; Finance reports live exclusively under the Reports domain nav.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import AdminReportsDomainSubNav from '@/app/frontend_admin/admin_navigation/components/reports_nav/AdminReportsDomainSubNav';
import { isAdminReportPathname } from '@/app/frontend_admin/admin_navigation/constants/AdminNavigationShellNavConstants';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

const LEAVES = ADMIN_NAVIGATION_ROUTES.leaves;

const NAV_GROUPS = [
  { key: 'transactionsOperations', labelKey: 'admin_navigation.AdminNavigation.financeGroups.transactionsOperations', items: [
      { href: LEAVES.financePayments, labelKey: 'admin_navigation.AdminNavigation.financeTabs.payments' },
      { href: LEAVES.financeExpenses, labelKey: 'admin_navigation.AdminNavigation.financeTabs.expenses' },
      { href: LEAVES.financeSummary, labelKey: 'admin_navigation.AdminNavigation.financeTabs.summary' },
      { href: LEAVES.financePayouts, labelKey: 'admin_navigation.AdminNavigation.financeTabs.payouts' }
  ] },
  { key: 'staffFinance', labelKey: 'admin_navigation.AdminNavigation.financeGroups.staffFinance', items: [
      { href: LEAVES.financePayroll, labelKey: 'admin_navigation.AdminNavigation.financeTabs.payroll' },
      { href: LEAVES.financeSalaryAdvances, labelKey: 'admin_navigation.AdminNavigation.financeTabs.salaryAdvances' },
      { href: LEAVES.financeStaffDues, labelKey: 'admin_navigation.AdminNavigation.financeTabs.staffDues' },
      { href: LEAVES.financeStaffLedger, labelKey: 'admin_navigation.AdminNavigation.financeTabs.staffLedger' }
  ] },
  { key: 'financialAnalyticsReports', labelKey: 'admin_navigation.AdminNavigation.financeGroups.financialAnalyticsReports', items: [
      { href: LEAVES.financeBranchPnl, labelKey: 'admin_navigation.AdminNavigation.financeTabs.branchPnl' },
      { href: LEAVES.financePlanRevenue, labelKey: 'admin_navigation.AdminNavigation.financeTabs.planRevenue' }
  ] },
] as const;

export default function AdminFinanceDomainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations();
  const isReport = isAdminReportPathname(pathname);

  return (
    <div className="min-h-full bg-page text-text-primary trainer-aurora-canvas">
      {isReport ? (
        <AdminReportsDomainSubNav />
      ) : (
        <nav aria-label={t('admin_navigation.AdminNavigation.financeNavigation')} className="border-b border-border bg-header-translucent backdrop-blur-md px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-1.5 overflow-x-auto trainer-shell-scrollbar">
            {NAV_GROUPS.map((group, groupIndex) => {
              const groupActive = group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
              return (
                <div key={group.key} className="flex items-center gap-1.5 shrink-0">
                  {groupIndex > 0 && <span className="h-5 w-px bg-border mx-1 shrink-0" aria-hidden="true" />}
                  {group.items.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`inline-flex min-h-11 min-w-11 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
                          active
                            ? 'border-border-focus bg-primary-subtle text-primary-text shadow-card'
                            : 'border-transparent text-secondary hover:bg-surface-hover hover:text-text-primary'
                        }`}
                      >
                        {t(item.labelKey)}
                      </Link>
                    );
                  })}
                  {groupActive ? <span className="sr-only">{t('admin_navigation.AdminNavigation.activeDomain')}</span> : null}
                </div>
              );
            })}
          </div>
        </nav>
      )}
      {children}
    </div>
  );
}
