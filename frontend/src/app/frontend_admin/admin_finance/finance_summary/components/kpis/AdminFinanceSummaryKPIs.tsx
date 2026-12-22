"use client";
// RESPONSIBILITY: Displays read-only Finance KPIs and exposes only the meaningful Pending Amount status filter.
// DATA FLOW: feature data/state and user input → AdminFinanceOverviewKPIs → accessible UI/events routed to owning hooks (admin_finance/finance_summary/components/kpis/AdminFinanceOverviewKPIs.tsx)

import {
  ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE,
  FINANCE_PAYMENT_STATUSES,
} from '@/app/frontend_admin/admin_finance/finance_summary/constants/AdminFinanceSummaryConstants';
import { ADMIN_FINANCE_SUMMARY_ROUTES } from '@/app/frontend_admin/admin_finance/finance_summary/config/admin_finance_summary.url_config';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_summary/hooks/useAdminFinanceSummaryLogic';
import { FileText, TrendingUp, IndianRupee, CreditCard } from 'lucide-react';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_summary/utils/AdminFinanceSummaryFormatCurrency';


/**
 * AdminFinanceOverviewKPIs renders the admin finance kpis UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinanceOverviewKPIs: Displays read-only Finance KPIs and exposes only the meaningful Pending Amount status filter.
 * @dependencies Consumes useAdminFinanceLogic, AdminFinanceFormatCurrency.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinanceOverviewKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';
  const { summary, summaryStatus, statusFilter, setStatusFilter } = useAdminFinanceLogic();
  if (summaryStatus === 'pending') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t('finance.admin_finance_revenue_summary.text_loading')}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        {[1, 2, 3, 4, 5].map((index) => (
          <div key={`summary-kpi-skeleton-${index}`} className="h-24 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        ))}
      </div>
    );
  }
  if (!summary || summaryStatus === 'error') return null;

  const periodRevenueLabel = (() => {
    if (range === 'last_month') return t('finance.AdminAuditRepair.lastMonthRevenue');
    if (range === 'last_3_months') return t('finance.AdminAuditRepair.last3MRevenue');
    if (range === 'this_year' || range === 'yearly') return t('finance.AdminAuditRepair.thisYearRevenue');
    if (range === 'custom') return t('finance.AdminAuditRepair.selectedRangeRevenue');
    return t('finance.AdminAuditRepair.monthlyRevenue');
  })();

  const kpis = [
    { label: t('finance.AdminAuditRepair.totalRevenue'), value: AdminFinanceFormatCurrency(summary.totalRevenue, ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE, locale), icon: TrendingUp, colorClass: 'text-success-text', bgClass: 'bg-success-bg', topBar: 'from-success via-primary to-transparent', href: ADMIN_FINANCE_SUMMARY_ROUTES.payments },
    { label: periodRevenueLabel, value: AdminFinanceFormatCurrency(summary.monthlyRevenue, ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE, locale), icon: IndianRupee, colorClass: 'text-primary', bgClass: 'bg-primary-subtle', topBar: 'from-primary via-warning to-transparent', href: ADMIN_FINANCE_SUMMARY_ROUTES.planRevenueAnalytics },
    { label: t('finance.AdminAuditRepair.pendingAmount'), value: AdminFinanceFormatCurrency(summary.pendingAmount, ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE, locale), icon: FileText, colorClass: 'text-warning-text', bgClass: 'bg-warning-bg', topBar: 'from-warning via-primary to-transparent', filter: FINANCE_PAYMENT_STATUSES[1] },
    { label: t('finance.AdminAuditRepair.totalExpenses'), value: AdminFinanceFormatCurrency(summary.totalExpenses, ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE, locale), icon: CreditCard, colorClass: 'text-danger-text', bgClass: 'bg-danger-bg', topBar: 'from-danger via-warning to-transparent', href: ADMIN_FINANCE_SUMMARY_ROUTES.expenses },
    { label: t('finance.AdminAuditRepair.netProfit'), value: AdminFinanceFormatCurrency(summary.netProfit, ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE, locale), icon: TrendingUp, colorClass: 'text-success-text', bgClass: 'bg-success-bg', topBar: 'from-success via-primary to-transparent', href: ADMIN_FINANCE_SUMMARY_ROUTES.branchProfitAndLoss },
  ] as const;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {kpis.map((kpi , __testIdIndex34) => {
        const isPendingFilter = 'filter' in kpi;
        const isActive = isPendingFilter && statusFilter === kpi.filter;
        const content = (
          <>
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${kpi.topBar}`} />
            <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${kpi.bgClass}`}><kpi.icon size={18} strokeWidth={2} aria-hidden="true" className={kpi.colorClass} /></div>
            <div className="relative min-w-0 flex-1"><p className="truncate text-xs font-semibold uppercase tracking-wider text-secondary">{kpi.label}</p><p className={`truncate text-xl font-extrabold tabular-nums mt-0.5 ${isActive ? kpi.colorClass : 'text-text-primary'}`}>{kpi.value}</p></div>
          </>
        );
        const className = `relative overflow-hidden flex items-center gap-3 rounded-2xl border bg-card p-4 text-left shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${isActive ? 'border-border-focus ring-2 ring-focus-ring' : 'border-border'} hover:border-border-focus`;
        if (isPendingFilter) {
          return (
            <button key={kpi.label} type="button" className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95 ${className} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ease-in-out`} aria-pressed={isActive} onClick={() => setStatusFilter(isActive ? 'All' : kpi.filter)} data-testid={`admin_finance-admin_finance-kpis-click-map34-${__testIdIndex34}-1`}>{content}</button>
          );
        }
        return (
          <Link key={kpi.label} href={kpi.href} className={`${className} no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page`}>
            {content}
          </Link>
        );
      })}
    </div>
  );
}
