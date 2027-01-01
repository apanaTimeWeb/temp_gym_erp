// RESPONSIBILITY: Renders ManagerPayrollAndLedgerPaymentModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import type { FormEvent } from 'react';

import { IndianRupee, Loader2, X } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureToManagerMinorUnits';
import { getManagerPayrollAndLedgerErrorMessage } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerErrorMessage';
import { useState } from 'react';

import { useManagerStaffPayrollAndAttendanceLogic } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceLogic';
import { useManagerStaffPayrollAndAttendancePaymentModalState } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendancePaymentModalState';
import { ManagerStaffPayrollAndAttendanceFormatCurrency } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceFormatters';


/** @description Renders the ManagerPayrollAndLedgerPaymentModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (7 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export default function ManagerPayrollAndLedgerPaymentModal() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const locale = useLocale();

  const { paymentModal, setPaymentModal, markPayrollPaid } = useManagerStaffPayrollAndAttendanceLogic();
  const { confirm } = useConfirm();
  const dialogRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { amount, setAmount, isSubmitting, setIsSubmitting } = useManagerStaffPayrollAndAttendancePaymentModalState(paymentModal);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(!!amount && !isSubmitting);
  const handleClose = () => { if (isSubmitting) return; void confirmAndClose(() => { keyRef.current = null; setSubmitError(null); setPaymentModal(null); }); };
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(paymentModal), onClose: handleClose });

  if (!paymentModal) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    setSubmitError(null);
    const confirmed = await confirm({ title: t('COPY_CONFIRM_SALARY_PAYMENT'), message: t('TEXT_CONFIRM_SALARY_PAYMENT_MESSAGE', { value: ManagerStaffPayrollAndAttendanceFormatCurrency(ManagerInfrastructureToManagerMinorUnits(Number(amount)), ManagerEnvConfig.currencyCode, locale), staff: paymentModal.staffName }), confirmText: t('COPY_RECORD_PAYMENT'), type: 'warning' });
    if (!confirmed) return;
    const minorAmount = ManagerInfrastructureToManagerMinorUnits(Number(amount));
    const fingerprint = JSON.stringify({ payrollId: paymentModal.payrollId, minorAmount });
    if (keyRef.current?.fingerprint !== fingerprint) {
      keyRef.current = { fingerprint, key: ManagerInfrastructureIdempotency() };
    }
    setIsSubmitting(true);
    try {
      await markPayrollPaid(paymentModal.payrollId, minorAmount, keyRef.current.key);
      keyRef.current = null;
      setPaymentModal(null);
    } catch (err) {
      setSubmitError(getManagerPayrollAndLedgerErrorMessage(err, t('TEXT_GENERIC_ERROR')));
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto">
      <div ref={dialogRef} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-sm max-h-dialog-desktop flex flex-col overflow-hidden border border-border" role="dialog" aria-modal="true" aria-labelledby="managerhrpaymentmodal-dialog-title">
        <div className="p-5 flex justify-between items-center border-b border-border shrink-0 bg-overlay">
          <h3 className="font-bold text-text-primary" id="managerhrpaymentmodal-dialog-title">{t('COPY_PAY_SALARY_2')}</h3>
          <button data-testid="manager_hr-manager-hr-payment-modal-close" aria-label={t('COPY_CLOSE_SALARY_PAYMENT_MODAL')} disabled={isSubmitting} type="button" onClick={handleClose} className="p-1.5 text-text-secondary min-h-11 min-w-11 inline-flex items-center justify-center hover:text-primary-text hover:bg-primary-subtle rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate data-testid="manager_hr-managerhrpaymentmodal-form-1" onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {submitError && (
            <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              {submitError}
            </div>
          )}
          <div className="p-4 rounded-xl bg-primary-subtle border border-border mb-2">
            <p className="text-sm text-text-secondary mb-1">{t('COPY_STAFF')}<strong className="text-text-primary">{paymentModal.staffName}</strong>
            </p>
            <p className="text-sm text-text-secondary">{t('COPY_PENDING')}<strong className="text-danger-text font-bold text-lg">{ManagerStaffPayrollAndAttendanceFormatCurrency(paymentModal.pendingAmount, ManagerEnvConfig.currencyCode, locale)}</strong>
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="manager-hr-payment-modal-amount" className="text-xs font-semibold text-text-secondary uppercase">{t('COPY_AMOUNT_PAYING')}</label>
              <button
                className="min-h-11 px-2 inline-flex items-center text-xs font-bold text-primary-text hover:underline rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
                data-testid="manager_hr-manager-hr-payment-modal-button-action"
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setSubmitError(null);
                  setAmount(ManagerInfrastructureFromManagerMinorUnits(paymentModal.pendingAmount));
                }}
              >{t('COPY_PAY_FULL')}</button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 start-0 ps-3 flex items-center pointer-events-none">
                <IndianRupee size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary" />
              </div>
              <input
                className="min-h-11 w-full ps-9 pe-4 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                data-testid="manager_hr-manager-hr-payment-modal-input-number"
                id="manager-hr-payment-modal-amount"
                type="number"
                required
                min="1"
                max={ManagerInfrastructureFromManagerMinorUnits(paymentModal.pendingAmount)}
                step="0.01"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value;
                  setSubmitError(null);
                  setAmount(val === '' ? '' : Number(val));
                }}
              />
            </div>
          </div>

          <div className="sticky bottom-0 bg-overlay border-t border-border pt-4 mt-6 shrink-0">
            <button
              data-testid="manager_hr-manager-hr-payment-modal-button-submit"
              aria-label={isSubmitting ? t('COPY_RECORDING') : t('CONFIRM_PAYMENT')}
              aria-busy={isSubmitting}
              type="submit"
              disabled={isSubmitting || Number(amount) <= 0 || Number(amount) > ManagerInfrastructureFromManagerMinorUnits(paymentModal.pendingAmount)}
              className="min-h-11 w-full py-2.5 bg-primary text-on-primary text-sm font-bold rounded-xl inline-flex items-center justify-center gap-2 hover:bg-primary-hover cursor-pointer motion-safe:transition-colors shadow-card disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {isSubmitting && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? t('COPY_RECORDING') : t('CONFIRM_PAYMENT')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const ManagerStaffPayrollAndAttendancePaymentModal = ManagerPayrollAndLedgerPaymentModal;

