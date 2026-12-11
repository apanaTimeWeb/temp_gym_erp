"use client";
// RESPONSIBILITY: Renders the TrainerEarningsPending UI for the owning Trainer feature; data access remains in the feature API/query layer.
import { CalendarClock, IndianRupee } from 'lucide-react';
import { useState } from 'react';

import { useLocale, useTranslations } from 'next-intl';

import { TRAINER_EARNINGS_PAYOUT_STATUS_STYLES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsConstants';

import { useTrainerEarningsQuery } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerEarningsQuery';

import { TrainerEarningsFormatDate } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsDisplayFormatters';

import { TrainerEarningsFormatCurrency } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsFormatCurrency';

import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureSkeletonBlock';
import TrainerEarningsOverviewAndLedgerAdvanceModal from './TrainerEarningsOverviewAndLedgerAdvanceModal';

/**
 * @description Renders the TrainerEarningsPending UI for the owning Trainer feature; data access remains in the feature API/query layer.
 * @dependencies Consumes owning-module props/state and localized UI configuration.
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Owns the earnings feature UI responsibility represented by TrainerEarningsPending, keeping feature behavior, state, and data ownership inside the Trainer module.
 * @dependencies Uses only documented earnings module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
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
    <section className="relative overflow-hidden bg-card border border-amber-500/30 rounded-2xl shadow-card" aria-label={t("TEXT_UPCOMING_PAYOUTS")}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F59E0B] via-[#FF5A1F] to-[#10B981]" />
      <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3 bg-header">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-section-title font-bold text-text-primary">{t("TEXT_UPCOMING_PAYOUTS")}</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300 tabular-nums">
            {pendingPayouts.length} {pendingPayouts.length === 1 ? 'Scheduled' : 'Scheduled'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowAdvanceModal(true)}
          className="h-11 min-h-11 inline-flex items-center justify-center gap-1.5 px-4 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:bg-primary-hover shadow-sm shadow-orange-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_earnings-request-advance-button"
        >
          <IndianRupee size={15} />
          Request Advance
        </button>
      </div>
      <div className="p-5">
        {pendingPayouts.length === 0 ? (
          <div className="py-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-start">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500 shrink-0">
              <CalendarClock size={18} strokeWidth={2} />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">{t("TEXT_NO_PENDING_PAYOUTS")}</p>
              <p className="text-xs text-secondary mt-0.5">{t("TEXT_YOU_ARE_ALL_CAUGHT_UP")}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pendingPayouts.map((p) => {
              const style = TRAINER_EARNINGS_PAYOUT_STATUS_STYLES[p.status];
              return (
                <div key={p.id} className="p-4 rounded-xl border border-border bg-page flex flex-col justify-between gap-3 hover:border-amber-500/40 motion-safe:transition-colors">
                  <div className="flex justify-between items-start gap-3">
                    <div className="min-w-0">
                      <p className="text-lg font-extrabold text-text-primary tabular-nums">{TrainerEarningsFormatCurrency(p.amount, p.currency, locale)}</p>
                      <p className="text-xs text-secondary mt-0.5 truncate">{p.period}</p>
                    </div>
                    <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${style?.bg || 'bg-input'} ${style?.text || 'text-secondary'}`} data-testid={`trainer_earnings-earnings-pending-status-${p.id}`}>
                      {style ? t(style.labelKey) : t('TEXT_STATUS_UNKNOWN')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-secondary pt-3 border-t border-border/70">
                    <CalendarClock size={15} className="text-amber-500 shrink-0" strokeWidth={2} />
                    <span>{t("TEXT_DUE_BY")} <strong className="text-text-primary font-semibold">{TrainerEarningsFormatDate(p.dueDate, locale)}</strong></span>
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
