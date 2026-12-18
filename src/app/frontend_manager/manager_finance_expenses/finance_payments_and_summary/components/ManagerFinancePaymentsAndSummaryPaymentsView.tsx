// RESPONSIBILITY: Renders the Payments screen body for Manager Finance; view selection is owned by the parent route controller.
'use client';
import { Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';
import ManagerFinancePaymentsAndSummaryFilters from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryFilters';
import ManagerFinancePaymentsAndSummaryTable from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryTable';

interface ManagerFinancePaymentsAndSummaryPaymentsViewProps { isPending: boolean; isError: boolean; errorMessage?: string; hasPayments: boolean; onRetry: () => void; }

export default function ManagerFinancePaymentsAndSummaryPaymentsView({ isPending, isError, errorMessage, hasPayments, onRetry }: ManagerFinancePaymentsAndSummaryPaymentsViewProps) {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-success via-info to-primary" />
      <ManagerFinancePaymentsAndSummaryFilters />
      {isPending ? <ManagerTableSkeleton rows={6} /> : isError ? (
        <div role="alert" aria-live="assertive" className="space-y-3 py-16 text-center">
          <p className="text-sm font-medium text-danger-text">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
          <button
            data-testid="manager_finance-manager-finance-payments-retry"
            type="button"
            onClick={onRetry}
            className="min-h-11 min-w-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          >
            {t('COPY_TRY_AGAIN_1')}
          </button>
        </div>
      ) : !hasPayments ? (
        <div className="space-y-2 py-16 text-center">
          <Wallet size={18} strokeWidth={2} className="mx-auto text-text-secondary opacity-40" aria-hidden="true" />
          <p className="text-sm font-medium text-text-secondary">{t('COPY_NO_PAYMENTS_FOUND_1')}</p>
        </div>
      ) : <ManagerFinancePaymentsAndSummaryTable />}
    </div>
  );
}
