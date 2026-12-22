// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryContent's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';


import ManagerFinancePaymentsAndSummaryDateFilterDropdown from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryDateFilterDropdown';
import ManagerFinancePaymentsAndSummaryKpiCards from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryKpiCards';
import ManagerFinancePaymentsAndSummaryPaymentModal from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryPaymentModal';
import { ManagerFinancePaymentsAndSummarySectionBoundary } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummarySectionBoundary';
import { FINANCE_TABS } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary_shared.constants';
import { MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENTS_VIEW } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary_view.constants';
import ManagerFinancePaymentsAndSummaryPaymentsView from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryPaymentsView';
import ManagerFinancePaymentsAndSummarySummaryView from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummarySummaryView';
import { useManagerFinancePaymentsAndSummaryLogic } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryLogic';
import { useManagerFinancePaymentsAndSummaryUiStore } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/state/useManagerFinancePaymentsAndSummaryUiStore';

/** @description Renders the ManagerFinancePaymentsAndSummaryContent component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (8 documented module/import dependencies).. @edge-case Preserves error state. */
export function ManagerFinancePaymentsAndSummaryContent() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const ui = useManagerFinancePaymentsAndSummaryUiStore();
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const { tab, setTab, payments, isPending, isError, errorMessage, reload } = useManagerFinancePaymentsAndSummaryLogic();

  const focusTab = (index: number) => {
    const nextTab = FINANCE_TABS[index];
    if (!nextTab) return;
    setTab(nextTab);
    tabButtonRefs.current[index]?.focus();
  };

  return (
    <div className="min-h-full pb-10">
      

      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <div className="relative min-w-0">
            <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_BRANCH_FINANCE')}</h1>
          </div>
          <div className="relative flex flex-wrap items-center gap-3 shrink-0">
            <ManagerFinancePaymentsAndSummaryDateFilterDropdown idPrefix="header" />
            <button
              type="button"
              onClick={() => ui.setShowModal(true)}
              data-testid="manager_finance-managerfinancecontent-button-record-payment"
              className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover shadow-button motion-safe:transition-[background-color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
            >
              <Plus size={18} strokeWidth={2} aria-hidden="true" />
              {t('TEXT_RECORD_PAYMENT')}
            </button>
          </div>
        </div>
        {/* KPIs */}
        <ManagerFinancePaymentsAndSummarySectionBoundary
          sectionName="kpis"
          fallbackTitle={t('COPY_FINANCE_UNAVAILABLE')}
          retryLabel={t('COPY_TRY_AGAIN_1')}
        >
          <ManagerFinancePaymentsAndSummaryKpiCards />
        </ManagerFinancePaymentsAndSummarySectionBoundary>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label={t('COPY_PAYMENT_VIEWS')}
          className="flex gap-1.5 bg-card border border-border rounded-2xl p-1.5 w-full sm:w-fit overflow-x-auto shadow-card"
        >
          {FINANCE_TABS.map((tabValue, mapIndex) => {
            const isSelected = tab === tabValue;
            return (
              <button
                key={tabValue}
                ref={(el) => { tabButtonRefs.current[mapIndex] = el; }}
                role="tab"
                id={`manager-finance-tab-${tabValue}`}
                aria-selected={isSelected}
                aria-controls={`manager-finance-panel-${tabValue}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setTab(tabValue)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                    event.preventDefault();
                    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
                    const dir = (event.key === 'ArrowRight') !== isRtl ? 1 : -1;
                    const nextIdx = (mapIndex + dir + FINANCE_TABS.length) % FINANCE_TABS.length;
                    focusTab(nextIdx);
                  } else if (event.key === 'Home') {
                    event.preventDefault();
                    focusTab(0);
                  } else if (event.key === 'End') {
                    event.preventDefault();
                    focusTab(FINANCE_TABS.length - 1);
                  }
                }}
                data-testid={`manager_finance-finance-managerfinancecontent-button-${tabValue}-${mapIndex}`}
                className={`min-h-11 whitespace-nowrap px-5 py-2 text-sm font-semibold rounded-xl motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer ${
                  isSelected ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
                type="button"
              >
                {tabValue === MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENTS_VIEW ? t('COPY_PAYMENTS') : t('COPY_SUMMARY')}
              </button>
            );
          })}
        </div>

        {/* Screen selection is URL-backed; each screen body is owned by the module views folder. */}
        <div
          role="tabpanel"
          id={`manager-finance-panel-${tab}`}
          aria-labelledby={`manager-finance-tab-${tab}`}
        >
          {tab === MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENTS_VIEW ? (
            <ManagerFinancePaymentsAndSummarySectionBoundary
              sectionName="payments"
              fallbackTitle={t('COPY_FINANCE_UNAVAILABLE')}
              retryLabel={t('COPY_TRY_AGAIN_1')}
            >
              <ManagerFinancePaymentsAndSummaryPaymentsView isPending={isPending} isError={isError} errorMessage={errorMessage} hasPayments={payments.length > 0} onRetry={reload} />
            </ManagerFinancePaymentsAndSummarySectionBoundary>
          ) : (
            <ManagerFinancePaymentsAndSummarySectionBoundary
              sectionName="summary"
              fallbackTitle={t('COPY_FINANCE_UNAVAILABLE')}
              retryLabel={t('COPY_TRY_AGAIN_1')}
            >
              <ManagerFinancePaymentsAndSummarySummaryView />
            </ManagerFinancePaymentsAndSummarySectionBoundary>
          )}
        </div>
        {ui.showModal ? <ManagerFinancePaymentsAndSummaryPaymentModal /> : null}
      </div>
    </div>
  );
}
