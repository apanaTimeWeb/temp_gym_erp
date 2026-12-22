// RESPONSIBILITY: Renders the module-owned Record Payment dialog; mutation and validation remain in the finance form hook.
'use client';
import { useRef } from 'react';

import { X, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';

import { useManagerFinancePaymentsAndSummaryPaymentForm } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryPaymentForm';

const INPUT_CLASS =
  'mt-1 min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page';

/**
 * @description Presents the Finance record-payment workflow with labelled RHF controls, noValidate focus management, and submit/loading feedback.
 * @dependencies useManagerFinancePaymentsAndSummaryPaymentForm and zero-business dialog focus infrastructure.
 * @edge-case The dialog preserves invalid form state and closes only after successful mutation reconciliation.
 */
export default function ManagerFinancePaymentsAndSummaryPaymentModal() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const ui = useManagerFinancePaymentsAndSummaryPaymentForm();
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: true, onClose: ui.close });
  const { register, watch, formState: { errors, isSubmitting } } = ui.form;
  const paymentType = watch('paymentType');
  const isBusy = isSubmitting || ui.createPayment.isPending;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="presentation">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="manager-finance-record-payment-title" data-testid="manager_finance-managerfinancepaymentmodal-dialog" className="my-auto flex max-h-dialog-desktop w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog">
        <div className="flex items-center justify-between gap-3 border-b border-border p-6 pb-4 shrink-0 bg-overlay">
          <h2 id="manager-finance-record-payment-title" className="text-lg font-bold text-text-primary">{t('TEXT_RECORD_PAYMENT')}</h2>
          <button type="button" aria-label={t('TEXT_CLOSE')} data-testid="manager_finance-managerfinancepaymentmodal-button-close" onClick={ui.close} className="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form noValidate onSubmit={ui.submit} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 pt-4 custom-scrollbar" data-testid="manager_finance-managerfinancepaymentmodal-form">
          {errors.root?.message && (
            <div role="alert" data-testid="manager_finance-payment-modal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {errors.root.message}
            </div>
          )}
          <div>
            <label htmlFor="manager-finance-payment-member" className="block text-sm font-medium text-text-secondary">{t('TEXT_MEMBER_ID')}</label>
            <input id="manager-finance-payment-member" maxLength={120} {...register('memberId')} data-testid="manager_finance-managerfinancepaymentmodal-input-member-id" className={INPUT_CLASS} aria-invalid={errors.memberId ? 'true' : undefined} aria-describedby={errors.memberId ? 'managerfinancepaymentmodal-memberId-error' : undefined} />
            {errors.memberId && <p id="managerfinancepaymentmodal-memberId-error" role="alert" data-testid="manager_finance-managerfinancepaymentmodal-error-member-id" className="mt-1 text-xs text-danger-text">{errors.memberId.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-finance-payment-type" className="block text-sm font-medium text-text-secondary">{t('COPY_PAYMENT_TYPE')}</label>
            <select id="manager-finance-payment-type" {...register('paymentType')} data-testid="manager_finance-managerfinancepaymentmodal-select-payment-type" className={INPUT_CLASS} aria-invalid={errors.paymentType ? 'true' : undefined} aria-describedby={errors.paymentType ? 'managerfinancepaymentmodal-paymentType-error' : undefined}>
              <option value="FULL">{t('COPY_PAYMENT_TYPE_FULL')}</option>
              <option value="PARTIAL">{t('COPY_PAYMENT_TYPE_PARTIAL')}</option>
              <option value="DUE_SETTLEMENT">{t('COPY_PAYMENT_TYPE_DUE_SETTLEMENT')}</option>
            </select>
            {errors.paymentType && <p id="managerfinancepaymentmodal-paymentType-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.paymentType.message}</p>}
          </div>
          {paymentType === 'PARTIAL' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="manager-finance-payment-remaining-due" className="block text-sm font-medium text-text-secondary">{t('TEXT_REMAINING_DUE')}</label>
                <input id="manager-finance-payment-remaining-due" type="number" min="0" step="0.01" {...register('remainingDue', { valueAsNumber: true })} data-testid="manager_finance-managerfinancepaymentmodal-input-remaining-due" className={INPUT_CLASS} placeholder="0.00" aria-invalid={errors.remainingDue ? 'true' : undefined} aria-describedby={errors.remainingDue ? 'managerfinancepaymentmodal-remainingDue-error' : undefined} />
                {errors.remainingDue && <p id="managerfinancepaymentmodal-remainingDue-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.remainingDue.message}</p>}
              </div>
              <div>
                <label htmlFor="manager-finance-payment-next-due-date" className="block text-sm font-medium text-text-secondary">{t('TEXT_NEXT_DUE_DATE')}</label>
                <input id="manager-finance-payment-next-due-date" type="date" {...register('nextDueDate')} data-testid="manager_finance-managerfinancepaymentmodal-input-next-due-date" className={INPUT_CLASS} aria-invalid={errors.nextDueDate ? 'true' : undefined} aria-describedby={errors.nextDueDate ? 'managerfinancepaymentmodal-nextDueDate-error' : undefined} />
                {errors.nextDueDate && <p id="managerfinancepaymentmodal-nextDueDate-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.nextDueDate.message}</p>}
              </div>
            </div>
          )}
          <div>
            <label htmlFor="manager-finance-payment-amount" className="block text-sm font-medium text-text-secondary">{t('TEXT_AMOUNT')}</label>
            <input id="manager-finance-payment-amount" type="number" min="0.01" step="0.01" {...register('amount', { valueAsNumber: true })} data-testid="manager_finance-managerfinancepaymentmodal-input-amount" className={INPUT_CLASS} aria-invalid={errors.amount ? 'true' : undefined} aria-describedby={errors.amount ? 'managerfinancepaymentmodal-amount-error' : undefined} />
            {errors.amount && <p id="managerfinancepaymentmodal-amount-error" role="alert" data-testid="manager_finance-managerfinancepaymentmodal-error-amount" className="mt-1 text-xs text-danger-text">{errors.amount.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-finance-payment-method" className="block text-sm font-medium text-text-secondary">{t('TEXT_METHOD')}</label>
            <select id="manager-finance-payment-method" {...register('method')} data-testid="manager_finance-managerfinancepaymentmodal-select-method" className={INPUT_CLASS} aria-invalid={errors.method ? 'true' : undefined} aria-describedby={errors.method ? 'managerfinancepaymentmodal-method-error' : undefined}>
              <option value="UPI" data-testid="manager_finance-manager-finance-payment-modal-option-1">{t('TEXT_UPI')}</option>
              <option value="Cash" data-testid="manager_finance-manager-finance-payment-modal-option-2">{t('COPY_CASH')}</option>
              <option value="Card" data-testid="manager_finance-manager-finance-payment-modal-option-3">{t('COPY_CARD')}</option>
              <option value="NetBanking" data-testid="manager_finance-manager-finance-payment-modal-option-4">{t('COPY_NETBANKING')}</option>
              <option value="Cheque" data-testid="manager_finance-manager-finance-payment-modal-option-5">{t('TEXT_CHEQUE')}</option>
              <option value="Other" data-testid="manager_finance-manager-finance-payment-modal-option-6">{t('TEXT_OTHER')}</option>
            </select>
            {errors.method && <p id="managerfinancepaymentmodal-method-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.method.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-finance-payment-paid-at" className="block text-sm font-medium text-text-secondary">{t('TEXT_PAID_AT')}</label>
            <input id="manager-finance-payment-paid-at" type="date" {...register('paidAt')} data-testid="manager_finance-managerfinancepaymentmodal-input-paid-at" className={INPUT_CLASS} aria-invalid={errors.paidAt ? 'true' : undefined} aria-describedby={errors.paidAt ? 'managerfinancepaymentmodal-paidAt-error' : undefined} />
            {errors.paidAt && <p id="managerfinancepaymentmodal-paidAt-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.paidAt.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-finance-payment-notes" className="block text-sm font-medium text-text-secondary">{t('TEXT_NOTES')}</label>
            <textarea id="manager-finance-payment-notes" maxLength={500} {...register('notes')} data-testid="manager_finance-managerfinancepaymentmodal-input-notes" rows={3} className="mt-1 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-invalid={errors.notes ? 'true' : undefined} aria-describedby={errors.notes ? 'managerfinancepaymentmodal-notes-error' : undefined} />
            {errors.notes && <p id="managerfinancepaymentmodal-notes-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.notes.message}</p>}
          </div>
          <div className="sticky bottom-0 bg-overlay flex justify-end gap-3 border-t border-border pt-4 shrink-0">
            <button type="button" onClick={ui.close} data-testid="manager_finance-managerfinancepaymentmodal-button-cancel" className="min-h-11 min-w-11 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer">{t('TEXT_CANCEL')}</button>
            <button type="submit" disabled={isBusy} aria-busy={isBusy} data-testid="manager_finance-managerfinancepaymentmodal-button-submit" className="flex min-h-11 min-w-32 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer">
              {isBusy ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
              {t('TEXT_SAVE_PAYMENT')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
