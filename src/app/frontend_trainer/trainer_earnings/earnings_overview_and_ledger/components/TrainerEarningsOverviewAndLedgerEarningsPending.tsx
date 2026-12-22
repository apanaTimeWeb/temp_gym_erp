"use client";
// RESPONSIBILITY: Renders upcoming scheduled payouts and triggers the payout advance modal.
import { useState } from 'react';
import { CalendarClock, IndianRupee } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { TRAINER_EARNINGS_PAYOUT_STATUS_STYLES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsConstants';
import { useTrainerEarningsQuery } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerEarningsQuery';
import { TrainerEarningsFormatDate } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsDisplayFormatters';
import { TrainerEarningsFormatCurrency } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsFormatCurrency';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureSkeletonBlock';
import TrainerEarningsOverviewAndLedgerAdvanceModal from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerAdvanceModal';

export default function TrainerEarningsPending() {
  const t = useTranslations('TRAINER_EARNINGS');
  const locale = useLocale();
  const { data, refetch } = useTrainerEarningsQuery();
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const pendingPayouts = data?.pendingPayouts || [];

  if (!data) {
    return <TrainerInfrastructureSkeletonBlock className="h-72 rounded-xl border border-border" />;
  }

  return (
    <section className="relative overflow-hidden bg-card border border-border rounded-2xl shadow-card" aria-label={t('TEXT_UPCOMING_PAYOUTS')}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-warning" />
      <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3 bg-header">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-section-title font-bold text-text-primary">{t('TEXT_UPCOMING_PAYOUTS')}</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-border bg-warning-bg text-warning-text tabular-nums">
            {t('TEXT_SCHEDULED_COUNT', { count: pendingPayouts.length })}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowAdvanceModal(true)}
          className="h-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-4 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          data-testid="trainer_earnings-request-advance-button"
        >
          <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('TEXT_REQUEST_ADVANCE')}</span>
        </button>
      </div>
      <div className="p-5">
        {pendingPayouts.length === 0 ? (
          <div className="py-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-start">
            <div className="w-10 h-10 rounded-xl bg-warning-bg border border-border flex items-center justify-center text-warning-text shrink-0">
              <CalendarClock size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">{t('TEXT_NO_PENDING_PAYOUTS')}</p>
              <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_YOU_ARE_ALL_CAUGHT_UP')}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pendingPayouts.map((p) => {
              const style = TRAINER_EARNINGS_PAYOUT_STATUS_STYLES[p.status];
              return (
                <div key={p.id} className="p-4 rounded-xl border border-border bg-surface-highlight flex flex-col justify-between gap-3 hover:border-border-hover motion-safe:transition-colors">
                  <div className="flex justify-between items-start gap-3">
                    <div className="min-w-0">
                      <p className="text-lg font-extrabold text-text-primary tabular-nums">{TrainerEarningsFormatCurrency(p.amount, p.currency, locale)}</p>
                      <p className="text-xs text-text-secondary mt-0.5 truncate">{p.period}</p>
                    </div>
                    <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${style?.bg || 'bg-input'} ${style?.text || 'text-text-secondary'}`} data-testid={`trainer_earnings-earnings-pending-status-${p.id}`}>
                      {style ? t(style.labelKey) : t('TEXT_STATUS_UNKNOWN')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-text-secondary pt-3 border-t border-border">
                    <CalendarClock size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
                    <span>{t('TEXT_DUE_BY')} <strong className="text-text-primary font-semibold">{TrainerEarningsFormatDate(p.dueDate, locale)}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TrainerEarningsOverviewAndLedgerAdvanceModal
        isOpen={showAdvanceModal}
        onClose={() => setShowAdvanceModal(false)}
        onSuccess={() => void refetch()}
      />
    </section>
  );
}
