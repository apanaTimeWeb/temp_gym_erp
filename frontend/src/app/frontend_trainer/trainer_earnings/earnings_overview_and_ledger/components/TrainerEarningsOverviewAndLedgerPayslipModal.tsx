"use client";
// RESPONSIBILITY: Printable payslip and remuneration advice modal for a selected ledger entry.
import { useRef } from 'react';
import { X, Printer, Receipt, CheckCircle2, ShieldCheck, Building2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { usePermissions } from '@/lib/usePermissions';
import { useTrainerEarningsOverviewAndLedgerDialogFocusTrap } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerDialogFocusTrap';
import { TRAINER_EARNINGS_PAYOUT_STATUS_STYLES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsConstants';
import type { TrainerEarningsHistoryRow } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';
import { TrainerEarningsFormatCurrency } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsFormatCurrency';
import {
  TrainerEarningsFormatDate,
  TrainerEarningsResolveRowLocaleKeys,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsDisplayFormatters';

interface TrainerEarningsPayslipModalProps {
  isOpen: boolean;
  row: TrainerEarningsHistoryRow | null;
  onClose: () => void;
}

export default function TrainerEarningsOverviewAndLedgerPayslipModal({
  isOpen,
  row,
  onClose,
}: TrainerEarningsPayslipModalProps) {
  const locale = useLocale();
  const t = useTranslations('TRAINER_EARNINGS');
  const { user: currentUser } = usePermissions();
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerEarningsOverviewAndLedgerDialogFocusTrap({
    isOpen: Boolean(isOpen && row),
    dialogRef,
    onEscape: onClose,
  });

  if (!isOpen || !row) return null;

  const statusStyle = TRAINER_EARNINGS_PAYOUT_STATUS_STYLES[row.status];
  const { statusKey, typeKey } = TrainerEarningsResolveRowLocaleKeys(row.status, row.type, Boolean(statusStyle));
  const invoiceNo = row.invoiceNumber || `INV-${row.id}`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payslip-modal-title"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      data-testid="trainer_earnings-payslip-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto bg-overlay border border-border rounded-2xl w-full max-w-xl max-h-dialog-desktop flex flex-col shadow-dialog overflow-hidden focus:outline-none print:border-none print:shadow-none print:m-0 print:w-full"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <Receipt size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
            <h2 id="payslip-modal-title" className="text-sm font-bold text-text-primary">
              {t('TEXT_PAYSLIP_MODAL_TITLE')}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_earnings-print-payslip-button"
            >
              <Printer size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_PRINT_PAYSLIP')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              aria-label={t('TEXT_CLOSE_PAYSLIP_MODAL')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 text-text-primary bg-card overflow-y-auto flex-1 min-h-0" id="printable-payslip">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-text-primary">
                <Building2 size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
                <span className="text-lg font-extrabold tracking-tight">{t('TEXT_PAYSLIP_ORG_NAME')}</span>
              </div>
              <p className="text-xs text-text-secondary">{t('TEXT_PAYSLIP_ORG_SUBTITLE')}</p>
              <p className="text-xs text-text-secondary">{t('TEXT_PAYSLIP_VOUCHER_LABEL')}</p>
            </div>
            <div className="text-start sm:text-end space-y-1">
              <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border border-border uppercase tracking-wider ${statusStyle?.bg ?? 'bg-input'} ${statusStyle?.text ?? 'text-text-secondary'}`}>
                {t(statusKey)}
              </span>
              <p className="text-xs text-text-secondary mt-1">{t('TEXT_INVOICE')} <strong className="text-text-primary">{invoiceNo}</strong></p>
              <p className="text-xs text-text-secondary">{t('TEXT_SORT_DATE')}: {TrainerEarningsFormatDate(row.date, locale)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface-highlight border border-border text-xs">
            <div>
              <p className="text-text-secondary font-medium">{t('TEXT_TRAINER_LABEL')}</p>
              <p className="font-bold text-sm text-text-primary mt-0.5">{displayValue(currentUser?.name)}</p>
              <p className="text-text-secondary mt-1">{t('TEXT_ID_LABEL')}: {displayValue(currentUser?.id)}</p>
            </div>
            <div>
              <p className="text-text-secondary font-medium">{t('TEXT_SESSION_REFERENCE_LABEL')}</p>
              <p className="font-bold text-sm text-text-primary mt-0.5">{displayValue(row.sessionId)}</p>
              <p className="text-text-secondary mt-1">{t('TEXT_TYPE_LABEL')}: <span className="uppercase">{t(typeKey)}</span></p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">{t('TEXT_REMUNERATION_BREAKDOWN')}</h3>
            <div className="border border-border rounded-xl overflow-hidden divide-y divide-border">
              <div className="flex items-center justify-between p-3 text-xs bg-surface-highlight font-semibold text-text-secondary">
                <span>{t('TEXT_SORT_DESCRIPTION')}</span>
                <span>{t('TEXT_AMOUNT_WITH_CURRENCY', { currency: row.currency })}</span>
              </div>
              <div className="flex items-center justify-between p-3 text-xs">
                <span>{row.description}</span>
                <span className="font-semibold text-text-primary">{TrainerEarningsFormatCurrency(row.amount, row.currency, locale)}</span>
              </div>
              <div className="flex items-center justify-between p-3 text-xs bg-surface-highlight">
                <span className="text-text-secondary">{t('TEXT_GROSS_AMOUNT')}</span>
                <span className="font-semibold text-text-primary">{TrainerEarningsFormatCurrency(row.amount, row.currency, locale)}</span>
              </div>
              <div className="flex items-center justify-between p-3 text-xs text-danger-text">
                <span>{t('TEXT_TDS_DEDUCTION_LABEL')}</span>
                <span className="font-medium tabular-nums">
                  {row.tdsDeducted == null
                    ? displayValue(row.tdsDeducted)
                    : `- ${TrainerEarningsFormatCurrency(row.tdsDeducted, row.currency, locale)}`}
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-primary-subtle text-primary-text font-bold text-sm">
                <span>{t('TEXT_NET_DISBURSED_PAYOUT')}</span>
                <span className="text-base text-text-primary font-extrabold tabular-nums">
                  {row.netPayout == null
                    ? displayValue(row.netPayout)
                    : TrainerEarningsFormatCurrency(row.netPayout, row.currency, locale)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border text-xs text-text-secondary">
            <div className="flex items-center gap-1.5 text-success-text font-medium">
              <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_DIGITALLY_VERIFIED_SLIP')}</span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_AUTOMATED_PAYROLL_ENGINE')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
