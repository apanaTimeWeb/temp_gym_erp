"use client";
// RESPONSIBILITY: Renders 4 clickable aggregate KPI cards (Total Revenue, Total Expenses,
// DATA FLOW: feature data/state and user input → AdminFinanceBranchProfitAndLossKPIs → accessible UI/events routed to owning hooks (admin_finance/finance_branch_profit_and_loss/components/kpis/AdminFinanceBranchProfitAndLossKPIs.tsx)

import { FINANCE_PNL_STATUS_FILTERS } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/constants/AdminFinanceBranchProfitAndLossConstants';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
// Net Profit, Margin %). Clicking a Profitable/Loss card filters the table below.

import { TrendingUp, TrendingDown, IndianRupee, Percent, Building2, AlertTriangle } from 'lucide-react';
import type { AdminFinancePnlKPIsProps } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/types/AdminFinanceBranchProfitAndLossKPIsPropsTypes';


import { formatPercent1dp } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossFormatters';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossFormatCurrency';

/**
 * AdminFinanceBranchProfitAndLossKPIs renders the admin finance pnl kpis UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinanceBranchProfitAndLossKPIs: Renders 4 clickable aggregate KPI cards (Total Revenue, Total Expenses,
 * @dependencies Consumes AdminFinanceTypes, AdminFinancePnlKPIsPropsTypes, AdminFinanceFormatters.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinanceBranchProfitAndLossKPIs({
  aggregates,
  statusFilter,
  onStatusFilterChange,
}: AdminFinancePnlKPIsProps) {
  const t = useTranslations();
  const locale = useLocale();
  const kpis = [
    {
      label: t('finance.AdminAuditRepair.totalRevenue'),
      value: AdminFinanceFormatCurrency(aggregates.totalRevenue, aggregates.currency, locale),
      icon: IndianRupee,
      iconColor: 'text-success-text',
      iconBg: 'bg-success-bg',
      activeBorder: 'border-border',
      filter: FINANCE_PNL_STATUS_FILTERS.ALL,
      subtext: t('finance.static.all_branches_combined'),
    },
    {
      label: t('finance.AdminAuditRepair.totalExpenses'),
      value: AdminFinanceFormatCurrency(aggregates.totalExpenses, aggregates.currency, locale),
      icon: TrendingDown,
      iconColor: 'text-danger-text',
      iconBg: 'bg-danger-bg',
      activeBorder: 'border-border',
      filter: FINANCE_PNL_STATUS_FILTERS.ALL,
      subtext: t('finance.static.operational_costs'),
    },
    {
      label: t('finance.AdminAuditRepair.netProfit'),
      value: AdminFinanceFormatCurrency(aggregates.totalNetProfit, aggregates.currency, locale),
      icon: aggregates.totalNetProfit >= 0 ? TrendingUp : TrendingDown,
      iconColor: aggregates.totalNetProfit >= 0 ? 'text-success-text' : 'text-danger-text',
      iconBg: aggregates.totalNetProfit >= 0 ? 'bg-success-bg' : 'bg-danger-bg',
      activeBorder: 'border-border',
      filter: FINANCE_PNL_STATUS_FILTERS.ALL,
      subtext: t('finance.AdminFinancePnlKPIs.marginSuffix', { pct: formatPercent1dp(aggregates.overallMarginPct, locale) }),
    },
    {
      label: t('finance.AdminAuditRepair.profitableBranches'),
      value: `${aggregates.profitableBranches}`,
      icon: Building2,
      iconColor: 'text-text-primary',
      iconBg: 'bg-primary-subtle',
      activeBorder: 'border-border',
      filter: FINANCE_PNL_STATUS_FILTERS.PROFITABLE,
      subtext: t('finance.static.click_to_filter'),
    },
    {
      label: t('finance.AdminAuditRepair.lossMakingBranches'),
      value: `${aggregates.lossMakingBranches}`,
      icon: AlertTriangle,
      iconColor: 'text-danger-text',
      iconBg: 'bg-danger-bg',
      activeBorder: 'border-border',
      filter: FINANCE_PNL_STATUS_FILTERS.LOSS,
      subtext: t('finance.static.click_to_filter'),
    },
    {
      label: t('finance.AdminAuditRepair.avgProfitMargin'),
      value: `${formatPercent1dp(aggregates.overallMarginPct, locale)}%`,
      icon: Percent,
      iconColor: 'text-warning-text',
      iconBg: 'bg-warning-bg',
      activeBorder: 'border-border',
      filter: FINANCE_PNL_STATUS_FILTERS.ALL,
      subtext: t('finance.static.across_all_branches'),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {kpis.map((k , __testIdIndex94) => {
        const isInteractive = k.filter === FINANCE_PNL_STATUS_FILTERS.PROFITABLE || k.filter === FINANCE_PNL_STATUS_FILTERS.LOSS;
        const isActive = isInteractive && statusFilter === k.filter;
        const cardContent = (
          <>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
            <div className={`w-9 h-9 rounded-xl border border-border flex items-center justify-center mb-3 ${k.iconBg}`}>
              <k.icon size={18} strokeWidth={2} aria-hidden="true" className={k.iconColor} />
            </div>
            <p className="text-xs font-semibold text-secondary uppercase tracking-wider leading-snug">{k.label}</p>
            <p className={`text-xl font-extrabold tabular-nums mt-0.5 break-words ${isActive ? k.iconColor : 'text-text-primary'}`}>{k.value}</p>
            <p className="text-xs text-secondary mt-0.5 leading-snug">{k.subtext}</p>
          </>
        );
        const cardClass = `relative overflow-hidden text-start rounded-2xl p-4 border shadow-card bg-card ${isActive ? 'border-primary ring-2 ring-focus-ring' : k.activeBorder} ${isInteractive ? 'hover:border-primary motion-safe:hover:-translate-y-0.5' : ''}`;
        return isInteractive ? (
          <button type="button" key={k.label} onClick={() => onStatusFilterChange(isActive ? 'ALL' : k.filter)} className={`ease-in-out motion-safe:active:scale-95 min-h-11 min-w-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ${cardClass}`} aria-pressed={isActive} aria-label={t('finance.AdminFinancePnlKPIs.auto_filterBy', { label: k.label })} data-testid={`admin_finance-admin_finance-pnl-kpis-click-map94-${__testIdIndex94}-1`}>{cardContent}</button>
        ) : <div key={k.label} className={cardClass}>{cardContent}</div>;
      })}
    </div>
  );
}
