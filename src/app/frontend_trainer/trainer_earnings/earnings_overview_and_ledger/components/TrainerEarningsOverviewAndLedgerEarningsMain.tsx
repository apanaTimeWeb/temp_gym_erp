"use client";
// RESPONSIBILITY: Renders the TrainerEarningsMain UI for the owning Trainer feature; data access remains in the feature API/query layer.
import { AlertCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerEarningsDateFilterDropdown from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsDateFilterDropdown';
import TrainerEarningsHistory from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsHistory';
import TrainerEarningsKPIs from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsKPIs';
import TrainerEarningsPending from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsPending';
import { useTrainerEarningsQuery } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerEarningsQuery';
import { getTrainerEarningsUserSafeError } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerUserSafeError';
import TrainerEarningsOverviewAndLedgerSectionErrorBoundary from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerSectionErrorBoundary';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureSkeletonBlock';

export default function TrainerEarningsMain() {
  const t = useTranslations('TRAINER_EARNINGS');
  const earningsQuery = useTrainerEarningsQuery();
  const { isPending, isError, isFetching, refetch, isInvalidRange } = earningsQuery;
  const pageHeader = (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-warning" />
      <div className="relative min-w-0">
        <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_EARNINGS')}</h1>
        <p className="text-sm text-text-secondary mt-1">{t('TEXT_EARNINGS_SUBTITLE')}</p>
      </div>
      <div className="relative w-full sm:w-auto shrink-0">
        <TrainerEarningsDateFilterDropdown />
      </div>
    </div>
  );

  if (isInvalidRange) {
    return <main className="min-h-full pb-10"><div className="p-4 sm:p-6 space-y-6">{pageHeader}</div></main>;
  }

  if (isPending) {
    return (
      <main className="min-h-full pb-10" data-testid="trainer_earnings-main-loading-state">
        <div className="p-4 sm:p-6 space-y-6">
          {pageHeader}
          <div className="flex items-center justify-center pt-8" aria-busy="true">
            <div className="w-full max-w-4xl space-y-4">
              <TrainerInfrastructureSkeletonBlock className="h-28 rounded-xl border border-border" />
              <TrainerInfrastructureSkeletonBlock className="h-72 rounded-xl border border-border" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (isError) {
    const fallbackText = t('TEXT_UNABLE_TO_LOAD_EARNINGS_RIGHT_NOW_PLEASE_RETRY');
    const safeDetail = getTrainerEarningsUserSafeError(earningsQuery.error, {
      network: t('TEXT_EARNINGS_ERROR_NETWORK'),
      timeout: t('TEXT_EARNINGS_ERROR_TIMEOUT'),
      unexpected: fallbackText,
    });
    return (
      <main className="min-h-full pb-10">
        <div className="p-4 sm:p-6 space-y-6">
          {pageHeader}
          <div className="bg-danger-bg border border-danger rounded-2xl p-5 flex items-start gap-3 text-danger-text max-w-md" role="alert" data-testid="trainer_earnings-trainer_earnings-main-danger-state-32-1">
            <AlertCircle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">{t('TEXT_FAILED_TO_LOAD_EARNINGS_DATA')}</p>
              <p className="text-sm mt-1">{fallbackText}</p>
              {safeDetail !== fallbackText && (
                <p className="text-xs mt-1 text-text-secondary">{safeDetail}</p>
              )}
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={isFetching}
                className="mt-3 h-11 min-h-11 inline-flex items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-60 cursor-pointer"
              >
                {isFetching ? t('TEXT_RETRYING') : t('TEXT_RETRY')}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-6">
        {pageHeader}
        <TrainerEarningsOverviewAndLedgerSectionErrorBoundary sectionName={t('TEXT_EARNINGS')}>
          <TrainerEarningsKPIs />
        </TrainerEarningsOverviewAndLedgerSectionErrorBoundary>
        <TrainerEarningsOverviewAndLedgerSectionErrorBoundary sectionName={t('TEXT_UPCOMING_PAYOUTS')}>
          <TrainerEarningsPending />
        </TrainerEarningsOverviewAndLedgerSectionErrorBoundary>
        <TrainerEarningsOverviewAndLedgerSectionErrorBoundary sectionName={t('TEXT_EARNINGS_LEDGER')}>
          <TrainerEarningsHistory />
        </TrainerEarningsOverviewAndLedgerSectionErrorBoundary>
      </div>
    </main>
  );
}
