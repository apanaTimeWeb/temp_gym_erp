"use client";
// RESPONSIBILITY: Modal dialog for submitting idempotent trainer payout advance requests via RHF + Zod.
import { useCallback, useEffect, useRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { X, IndianRupee, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTrainerEarningsOverviewAndLedgerDialogFocusTrap } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerDialogFocusTrap';
import { TrainerEarningsAdvanceFormSchema } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/schemas/TrainerEarningsOverviewAndLedgerEarningsDomainSchemas';
import { useTrainerEarningsOverviewAndLedgerAdvanceMutation } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerAdvanceMutation';
import { TrainerEarningsFormatCurrency } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsFormatCurrency';
import { getTrainerEarningsUserSafeError } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerUserSafeError';
import type { TrainerEarningsOverviewAndLedgerAdvanceModalProps } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerAdvanceModalProps';
import type { TrainerEarningsAdvanceFormValues } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';

function getDefaultNeedByDate(): string {
  return format(addDays(new Date(), 2), 'yyyy-MM-dd');
}

export default function TrainerEarningsOverviewAndLedgerAdvanceModal({
  isOpen,
  onClose,
  onSuccess,
}: TrainerEarningsOverviewAndLedgerAdvanceModalProps) {
  const t = useTranslations('TRAINER_EARNINGS');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);
  const { submitAdvance, resetIdempotency, isPending } =
    useTrainerEarningsOverviewAndLedgerAdvanceMutation();
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const form = useForm<TrainerEarningsAdvanceFormValues>({
    resolver: zodResolver(TrainerEarningsAdvanceFormSchema),
    defaultValues: {
      amount: 15000,
      reason: '',
      needByDate: getDefaultNeedByDate(),
    },
    mode: 'onTouched',
  });

  const handleRequestClose = useCallback(() => {
    if (isPending) return;
    resetIdempotency();
    onClose();
  }, [isPending, onClose, resetIdempotency]);

  useTrainerEarningsOverviewAndLedgerDialogFocusTrap({
    isOpen,
    dialogRef,
    onEscape: handleRequestClose,
    disabled: isPending,
  });

  // Effect contract: warn before unloading if the open advance modal has unsaved form edits.
  useEffect(() => {
    if (!isOpen || !form.formState.isDirty) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [form.formState.isDirty, isOpen]);

  if (!isOpen) return null;

  const { errors } = form.formState;
  const formattedLimit = TrainerEarningsFormatCurrency(3000000, 'INR', locale);

  const onValidSubmit = async (values: TrainerEarningsAdvanceFormValues) => {
    setStatusMessage(null);
    form.clearErrors('root');
    try {
      const response = await submitAdvance({
        amount: Math.round(values.amount * 100),
        reason: values.reason.trim(),
        needByDate: values.needByDate,
      });
      const formattedAmount = TrainerEarningsFormatCurrency(Math.round(values.amount * 100), 'INR', locale);
      setStatusMessage({
        type: 'success',
        text: response.message || t('TEXT_ADVANCE_SUBMIT_SUCCESS', { amount: formattedAmount }),
      });
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      const errorText = getTrainerEarningsUserSafeError(err, {
        network: t('TEXT_EARNINGS_ERROR_NETWORK'),
        timeout: t('TEXT_EARNINGS_ERROR_TIMEOUT'),
        unexpected: t('TEXT_ADVANCE_SUBMIT_FAILED'),
      });
      form.setError('root', { message: errorText });
      setStatusMessage({
        type: 'error',
        text: errorText,
      });
    }
  };

  const handleInvalidSubmit = (formErrors: Record<string, unknown>) => {
    const firstField = Object.keys(formErrors)[0] as keyof TrainerEarningsAdvanceFormValues | undefined;
    if (firstField) form.setFocus(firstField);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="advance-modal-title"
      onMouseDown={(event) => { if (event.target === event.currentTarget) handleRequestClose(); }}
      data-testid="trainer_earnings-advance-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto bg-overlay border border-border rounded-2xl w-full max-w-md flex flex-col shadow-dialog overflow-hidden focus:outline-none"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center border border-border">
              <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 id="advance-modal-title" className="text-sm font-bold text-text-primary">
              {t('TEXT_ADVANCE_MODAL_TITLE')}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            disabled={isPending}
            className="min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_CLOSE_MODAL')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={form.handleSubmit(onValidSubmit, handleInvalidSubmit)} className="p-6 space-y-4">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border text-xs text-text-secondary leading-relaxed">
            {t('TEXT_ADVANCE_POLICY_NOTE')}
          </div>

          <div>
            <label htmlFor="advance-amount" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              {t('TEXT_ADVANCE_AMOUNT_LABEL')}
            </label>
            <input
              id="advance-amount"
              type="number"
              min="1000"
              max="50000"
              step="500"
              {...form.register('amount', { valueAsNumber: true })}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'advance-amount-error' : undefined}
              className={`w-full min-h-11 px-4 bg-input border rounded-lg text-sm text-text-primary font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.amount ? 'border-danger' : 'border-border-input'
              }`}
              placeholder="15000"
              data-testid="trainer_earnings-advance-amount-input"
            />
            {errors.amount ? (
              <p id="advance-amount-error" className="text-xs text-danger-text mt-1">{t(errors.amount.message ?? 'ERR_ADVANCE_AMOUNT_RANGE')}</p>
            ) : (
              <p className="text-xs text-text-secondary mt-1">{t('TEXT_ADVANCE_LIMIT_HINT', { limit: formattedLimit })}</p>
            )}
          </div>

          <div>
            <label htmlFor="advance-reason" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              {t('TEXT_ADVANCE_REASON_LABEL')}
            </label>
            <textarea
              id="advance-reason"
              rows={3}
              maxLength={300}
              {...form.register('reason')}
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? 'advance-reason-error' : undefined}
              className={`w-full p-3 bg-input border rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.reason ? 'border-danger' : 'border-border-input'
              }`}
              placeholder={t('PLACEHOLDER_ADVANCE_REASON')}
              data-testid="trainer_earnings-advance-reason-input"
            />
            {errors.reason && (
              <p id="advance-reason-error" className="text-xs text-danger-text mt-1">{t(errors.reason.message ?? 'ERR_ADVANCE_REASON_REQUIRED')}</p>
            )}
          </div>

          <div>
            <label htmlFor="advance-need-by" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              {t('TEXT_ADVANCE_NEED_BY_LABEL')}
            </label>
            <input
              id="advance-need-by"
              type="date"
              {...form.register('needByDate')}
              aria-invalid={Boolean(errors.needByDate)}
              aria-describedby={errors.needByDate ? 'advance-need-by-error' : undefined}
              className={`w-full min-h-11 px-3 bg-input border rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.needByDate ? 'border-danger' : 'border-border-input'
              }`}
              data-testid="trainer_earnings-advance-date-input"
            />
            {errors.needByDate && (
              <p id="advance-need-by-error" className="text-xs text-danger-text mt-1">{t(errors.needByDate.message ?? 'ERR_ADVANCE_DATE_REQUIRED')}</p>
            )}
          </div>

          {statusMessage && (
            <div
              role={statusMessage.type === 'error' ? 'alert' : 'status'}
              className={`p-3 rounded-lg flex items-center gap-2 text-xs font-medium border ${
                statusMessage.type === 'success' ? 'bg-success-bg text-success-text border-border' : 'bg-danger-bg text-danger-text border-danger'
              }`}
            >
              {statusMessage.type === 'success' ? <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> : <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-border">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={isPending}
              className="min-h-11 px-4 rounded-xl border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
            >
              {t('TEXT_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="min-h-11 min-w-44 justify-center px-5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              data-testid="trainer_earnings-advance-submit-button"
            >
              {isPending ? (
                <>
                  <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                  <span>{t('TEXT_SUBMITTING')}</span>
                </>
              ) : (
                <span>{t('TEXT_SUBMIT_ADVANCE_REQUEST')}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
