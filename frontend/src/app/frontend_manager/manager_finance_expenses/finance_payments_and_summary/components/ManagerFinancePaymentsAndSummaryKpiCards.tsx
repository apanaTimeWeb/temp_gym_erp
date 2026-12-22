// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryKpiCards's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { IndianRupee, Wallet, Clock, TrendingUp, Percent, ArrowLeftRight } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { ManagerFinancePaymentsAndSummaryKpiCard } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryKpiCard';
import { useManagerFinancePaymentsAndSummaryLogic } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryLogic';
import { ManagerFinancePaymentsAndSummaryFormatCurrency, ManagerFinancePaymentsAndSummaryFormatNumber } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryFormatters';



/** @description Renders the ManagerFinancePaymentsAndSummaryKpiCards component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (4 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerFinancePaymentsAndSummaryKpiCards() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const locale = useLocale();
  const { summary, summaryPending, summaryError, range, reload } = useManagerFinancePaymentsAndSummaryLogic();

  if (summaryPending && !summary) {
    return (
      <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4" aria-label={t('COPY_MONTH')}>
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div key={`finance-kpi-skeleton-${idx}`} className="h-24 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  if (summaryError && !summary) {
    return (
      <div role="alert" data-testid="manager_finance-summary-kpis-error" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
        <p className="font-medium">{summaryError}</p>
        <button
          type="button"
          data-testid="manager_finance-summary-kpis-retry"
          onClick={reload}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_TRY_AGAIN_1')}
        </button>
      </div>
    );
  }

  const periodRevenueLabel = (() => {
    if (range === 'last_month') return t('COPY_LAST_MONTH');
    if (range === 'last_3_months') return t('COPY_LAST_3_MONTHS');
    if (range === 'last_6_months') return t('COPY_LAST_6_MONTHS');
    if (range === 'this_year') return t('COPY_THIS_YEAR');
    if (range === 'custom') return t('COPY_SELECTED_RANGE');
    return t('COPY_MONTH');
  })();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
      <ManagerFinancePaymentsAndSummaryKpiCard label={t("COPY_TOTAL_REVENUE")}   value={summary ? ManagerFinancePaymentsAndSummaryFormatCurrency(summary.totalRevenue, ManagerEnvConfig.currencyCode, locale)   : '—'} icon={<TrendingUp size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />} color="bg-success-bg" />
      <ManagerFinancePaymentsAndSummaryKpiCard label={periodRevenueLabel}      value={summary ? ManagerFinancePaymentsAndSummaryFormatCurrency(summary.monthlyRevenue, ManagerEnvConfig.currencyCode, locale) : '—'} icon={<IndianRupee size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />} color="bg-primary-subtle" />
      <ManagerFinancePaymentsAndSummaryKpiCard label={t("COPY_TOTAL_PAYMENTS")}  value={summary ? ManagerFinancePaymentsAndSummaryFormatNumber(summary.totalPayments, locale) : '—'} icon={<Wallet size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />} color="bg-info-bg"    />
      <ManagerFinancePaymentsAndSummaryKpiCard label={t("COPY_PENDING_AMOUNT")}  value={summary ? ManagerFinancePaymentsAndSummaryFormatCurrency(summary.pendingAmount, ManagerEnvConfig.currencyCode, locale)  : '—'} icon={<Clock size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />} color="bg-warning-bg" />
      <ManagerFinancePaymentsAndSummaryKpiCard label={t("COPY_GST_COLLECTED")}   value={summary ? ManagerFinancePaymentsAndSummaryFormatCurrency(summary.gstCollected || 0, ManagerEnvConfig.currencyCode, locale) : '—'} icon={<Percent size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />} color="bg-success-bg" />
      <ManagerFinancePaymentsAndSummaryKpiCard label={t("COPY_TOTAL_REFUNDS")}   value={summary ? ManagerFinancePaymentsAndSummaryFormatCurrency(summary.totalRefunds || 0, ManagerEnvConfig.currencyCode, locale) : '—'} icon={<ArrowLeftRight size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />} color="bg-danger-bg" />
    </div>
  );
}
