"use client";
// RESPONSIBILITY: Renders mobile card rows for the Trainer earnings ledger on viewports below md.
import { Receipt } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureTooltip';
import { TRAINER_EARNINGS_PAYOUT_STATUS_STYLES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsConstants';
import {
  TrainerEarningsFormatDate,
  TrainerEarningsResolveRowLocaleKeys,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsDisplayFormatters';
import { TrainerEarningsFormatCurrency } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsFormatCurrency';
import type { TrainerEarningsHistoryRow } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';

interface TrainerEarningsHistoryMobileListProps {
  rows: TrainerEarningsHistoryRow[];
  locale: string;
  onSelectPayslip: (row: TrainerEarningsHistoryRow) => void;
}

/** Mobile card stack for Trainer earnings ledger entries. */
export default function TrainerEarningsOverviewAndLedgerHistoryMobileList({
  rows,
  locale,
  onSelectPayslip,
}: TrainerEarningsHistoryMobileListProps) {
  const t = useTranslations('TRAINER_EARNINGS');

  return (
    <div className="md:hidden divide-y divide-border">
      {rows.map((row) => {
        const style = TRAINER_EARNINGS_PAYOUT_STATUS_STYLES[row.status];
        const { statusKey, typeKey } = TrainerEarningsResolveRowLocaleKeys(row.status, row.type, Boolean(style));

        return (
          <article key={row.id} className="p-4 bg-card" data-testid={`trainer_earnings-history-card${row.id}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <TrainerInfrastructureTooltip content={row.description}>
                  <p className="font-medium text-text-primary truncate">{row.description}</p>
                </TrainerInfrastructureTooltip>
                <p className="text-xs text-text-secondary mt-1">
                  {TrainerEarningsFormatDate(row.date, locale)} · {t(typeKey)}
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${style?.bg ?? 'bg-input'} ${style?.text ?? 'text-text-secondary'}`}
                data-testid={`trainer_earnings-earnings-history-mobile-status-${row.id}`}
              >
                {t(statusKey)}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-text-secondary">{t('TEXT_NET_PAYOUT')}</span>
              <span className="text-sm font-semibold text-text-primary tabular-nums">
                {row.netPayout == null
                  ? displayValue(row.netPayout)
                  : TrainerEarningsFormatCurrency(row.netPayout, row.currency, locale)}
              </span>
            </div>

            <div className="mt-2.5 pt-2.5 border-t border-border flex justify-end">
              <button
                type="button"
                onClick={() => onSelectPayslip(row)}
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 bg-info-bg hover:bg-surface-hover text-info-text border border-border rounded-xl text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                aria-label={t('TEXT_VIEW_PAYSLIP_ARIA', { description: row.description })}
                data-testid={`trainer_earnings-mobile-view-payslip-${row.id}`}
              >
                <Receipt size={18} strokeWidth={2} aria-hidden="true" />
                {t('TEXT_VIEW_PAYSLIP')}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
