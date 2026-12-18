"use client";
// RESPONSIBILITY: Displays read-only Finance KPIs and exposes only the meaningful Pending Amount status filter.
// DATA FLOW: feature data/state and user input → AdminFinanceOverviewKPIs → accessible UI/events routed to owning hooks

import { CreditCard, FileText, IndianRupee, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  FINANCE_DEFAULT_CURRENCY_CODE,
  FINANCE_PAYMENT_STATUSES,
} from '@/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesConstants';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesLogic';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesFormatCurrency';

export default function AdminFinanceOverviewKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const { summary, summaryStatus, statusFilter, setStatusFilter } = useAdminFinanceLogic();
  if (!summary || summaryStatus === 'error') return null;

  const kpis = [
    {
      label: t('finance.AdminAuditRepair.totalRevenue'),
      value: AdminFinanceFormatCurrency(summary.totalRevenue, FINANCE_DEFAULT_CURRENCY_CODE, locale),
      icon: TrendingUp,
      colorClass: 'text-success-text',
      bgClass: 'bg-success-bg',
      topBarClass: 'bg-success',
      activeBorder: 'border-success',
    },
    {
      label: t('finance.AdminAuditRepair.monthlyRevenue'),
      value: AdminFinanceFormatCurrency(summary.monthlyRevenue, FINANCE_DEFAULT_CURRENCY_CODE, locale),
      icon: IndianRupee,
      colorClass: 'text-primary-text',
      bgClass: 'bg-primary-subtle',
      topBarClass: 'bg-primary',
      activeBorder: 'border-primary',
    },
    {
      label: t('finance.AdminAuditRepair.pendingAmount'),
      value: AdminFinanceFormatCurrency(summary.pendingAmount, FINANCE_DEFAULT_CURRENCY_CODE, locale),
      icon: FileText,
      colorClass: 'text-warning-text',
      bgClass: 'bg-warning-bg',
      topBarClass: 'bg-warning',
      activeBorder: 'border-warning ring-2 ring-focus-ring',
      filter: FINANCE_PAYMENT_STATUSES[1],
    },
    {
      label: t('finance.AdminAuditRepair.totalExpenses'),
      value: AdminFinanceFormatCurrency(summary.totalExpenses, FINANCE_DEFAULT_CURRENCY_CODE, locale),
      icon: CreditCard,
      colorClass: 'text-danger-text',
      bgClass: 'bg-danger-bg',
      topBarClass: 'bg-danger',
      activeBorder: 'border-danger',
    },
    {
      label: t('finance.AdminAuditRepair.netProfit'),
      value: AdminFinanceFormatCurrency(summary.netProfit, FINANCE_DEFAULT_CURRENCY_CODE, locale),
      icon: TrendingUp,
      colorClass: 'text-success-text',
      bgClass: 'bg-success-bg',
      topBarClass: 'bg-success',
      activeBorder: 'border-success',
    },
  ] as const;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {kpis.map((kpi, __testIdIndex34) => {
        const isPendingFilter = 'filter' in kpi;
        const isActive = isPendingFilter && statusFilter === kpi.filter;
        const content = (
          <>
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${kpi.topBarClass}`} />
            <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${kpi.bgClass}`}>
              <kpi.icon size={18} strokeWidth={2} aria-hidden="true" className={kpi.colorClass} />
            </div>
            <div className="relative min-w-0 flex-1">
              <p className="truncate text-xs font-semibold uppercase tracking-wider text-secondary">{kpi.label}</p>
              <p className={`truncate text-xl font-extrabold tabular-nums mt-0.5 ${isActive ? kpi.colorClass : 'text-text-primary'}`}>
                {kpi.value}
              </p>
            </div>
          </>
        );
        const className = `relative overflow-hidden flex items-center gap-3 rounded-2xl border bg-card p-4 text-start shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 ${
          isActive ? kpi.activeBorder : 'border-border'
        }`;
        return isPendingFilter ? (
          <button
            key={kpi.label}
            type="button"
            className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95 ${className} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
            aria-pressed={isActive}
            onClick={() => setStatusFilter(isActive ? 'All' : kpi.filter)}
            data-testid={`admin_finance-admin_finance-kpis-click-map34-${__testIdIndex34}-1`}
          >
            {content}
          </button>
        ) : (
          <div key={kpi.label} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
