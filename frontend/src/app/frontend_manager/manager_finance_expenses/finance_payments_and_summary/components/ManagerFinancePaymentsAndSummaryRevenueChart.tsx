"use client";
// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryRevenueChart's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ManagerFinancePaymentsAndSummaryMethodBreakdown } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryMethodBreakdown';
import { ManagerFinancePaymentsAndSummaryRevenueExpenseChart } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryRevenueExpenseChart';
import { useManagerFinancePaymentsAndSummaryLogic } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryLogic';

/** @description Renders the ManagerFinancePaymentsAndSummaryRevenueChart component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies). @edge-case Preserves loading and error-recovery states cleanly. */
export default function ManagerFinancePaymentsAndSummaryRevenueChart() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const { summary, summaryError, reload } = useManagerFinancePaymentsAndSummaryLogic();

  if (summaryError && !summary) {
    return (
      <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-6 text-center space-y-3">
        <p className="text-sm font-medium text-danger-text">{summaryError}</p>
        <button
          type="button"
          onClick={reload}
          className="min-h-11 min-w-11 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_TRY_AGAIN_1')}
        </button>
      </div>
    );
  }

  if (!summary) {
    return (
      <div role="status" aria-busy="true" className="flex items-center justify-center gap-2 py-20" aria-label={t('COPY_REVENUE_TREND')}>
        <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden text-primary-text" aria-hidden="true" />
        <span className="text-sm text-text-secondary">{t('COPY_LOADING')}</span>
      </div>
    );
  }

  return (
    <>
      <ManagerFinancePaymentsAndSummaryRevenueExpenseChart data={summary.monthlyData ?? []} />
      <ManagerFinancePaymentsAndSummaryMethodBreakdown data={summary.revenueByMethod} />
    </>
  );
}
