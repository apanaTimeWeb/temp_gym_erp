// RESPONSIBILITY: Renders ManagerMembersDirectoryAddPaymentModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { X } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryLocalEnvConfig';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLocalUnsavedChangesGuard';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalIdempotency';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalToMinorUnits';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalFromMinorUnits';

import { MANAGER_MEMBER_MAX_AMOUNT_MAJOR_UNITS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_validation.constants';
import { MEMBER_PAYMENT_METHOD_OPTIONS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_ui.constants';
import { useManagerMembersDirectoryLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLogic';
import { ManagerMembersDirectoryFormatCurrency } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryFormatters';

/** @description Renders the ManagerMembersDirectoryAddPaymentModal component for its owning Manager frontend boundary. */
export default function ManagerMembersDirectoryAddPaymentModal() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const locale = useLocale();

  const { showPaymentModal, setShowPaymentModal, recordPayment, selectedMember } = useManagerMembersDirectoryLogic();
  const { confirm } = useConfirm();
  const dialogRef = useRef<HTMLDivElement>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const idempotencyPayloadRef = useRef<string | null>(null);
  const [amount, setAmount] = useState<number | ''>('');
  const [method, setMethod] = useState('UPI');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const syncKey = showPaymentModal && selectedMember ? `${selectedMember.id}:${selectedMember.pendingAmount}` : null;
  const [prevSyncKey, setPrevSyncKey] = useState<string | null>(null);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (syncKey && selectedMember) {
      setAmount(selectedMember.pendingAmount > 0 ? ManagerInfrastructureFromManagerMinorUnits(selectedMember.pendingAmount) : '');
      setPaymentError(null);
    }
  }

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(Boolean(amount) && !isSubmitting);
  const handleClose = () => {
    if (isSubmitting) return;
    void confirmAndClose(() => {
      idempotencyKeyRef.current = null;
      idempotencyPayloadRef.current = null;
      setAmount('');
      setMethod('UPI');
      setPaymentError(null);
      setShowPaymentModal(false);
    });
  };
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(showPaymentModal && selectedMember), onClose: handleClose });

  if (!showPaymentModal || !selectedMember) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    if (!amount || Number(amount) <= 0 || Number(amount) > MANAGER_MEMBER_MAX_AMOUNT_MAJOR_UNITS) {
      setPaymentError(t('VALIDATION_PAYMENT_AMOUNT_REQUIRED'));
      document.getElementById('manager-managermembersaddpaymentmodal-field-1')?.focus();
      return;
    }
    const confirmed = await confirm({ title: t("COPY_CONFIRM_PAYMENT"), message: t("TEXT_RECORD_PAYMENT_MESSAGE", { amount: ManagerMembersDirectoryFormatCurrency(ManagerInfrastructureToManagerMinorUnits(Number(amount)), ManagerEnvConfig.currencyCode, locale), member: selectedMember?.name ?? t("TEXT_MEMBER_FALLBACK") }), confirmText: t("COPY_RECORD_PAYMENT_1"), type: 'warning' });
    if (!confirmed) return;
    const intentFingerprint = JSON.stringify({ memberId: selectedMember.id, amount: Number(amount), method });
    if (idempotencyPayloadRef.current !== intentFingerprint) {
      idempotencyKeyRef.current = ManagerInfrastructureIdempotency();
      idempotencyPayloadRef.current = intentFingerprint;
    }
    idempotencyKeyRef.current ??= ManagerInfrastructureIdempotency();
    setIsSubmitting(true);
    try {
      await recordPayment({ amount: Number(amount), method }, idempotencyKeyRef.current!);
      idempotencyKeyRef.current = null;
      idempotencyPayloadRef.current = null;
    } catch (error) {
      setPaymentError(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
      <div ref={dialogRef} tabIndex={-1} className="my-auto bg-overlay w-full max-w-md max-h-dialog-desktop rounded-2xl shadow-dialog overflow-hidden flex flex-col border border-border" role="dialog" aria-modal="true" aria-labelledby="managermembersaddpaymentmodal-dialog-title">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0 bg-overlay">
          <h2 className="text-xl font-bold text-text-primary" id="managermembersaddpaymentmodal-dialog-title">{t("COPY_RECORD_PAYMENT_2")}</h2>
          <button data-testid="manager_members-manager-add-payment-modal-close-1" aria-label={t("COPY_CLOSE_PAYMENT_MODAL")} onClick={handleClose} disabled={isSubmitting} className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-primary-text rounded-full hover:bg-input motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer" type="button">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form data-testid="manager_members-managermembersaddpaymentmodal-form-1" noValidate onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {paymentError && (
            <p role="alert" data-testid="manager_members-add-payment-modal-error" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {paymentError}
            </p>
          )}
          {(selectedMember.pendingAmount > 0 || (selectedMember.advanceAmount && selectedMember.advanceAmount > 0)) && (
            <div className={`p-3 rounded-lg border mb-4 ${selectedMember.pendingAmount > 0 ? 'bg-danger-bg border-danger' : 'bg-success-bg border-success'}`}>
              <p className={`text-sm font-semibold ${selectedMember.pendingAmount > 0 ? 'text-danger-text' : 'text-success-text'}`}>
                {selectedMember.pendingAmount > 0
                  ? t("TEXT_CURRENT_DUES_WITH_AMOUNT", { amount: ManagerMembersDirectoryFormatCurrency(selectedMember.pendingAmount, ManagerEnvConfig.currencyCode, locale) })
                  : t("TEXT_ADVANCE_BALANCE", { amount: ManagerMembersDirectoryFormatCurrency(selectedMember.advanceAmount || 0, ManagerEnvConfig.currencyCode, locale) })}
              </p>
            </div>
          )}

          <div>
            <label htmlFor="manager-managermembersaddpaymentmodal-field-1" className="block text-sm font-medium text-text-primary mb-1.5">{t("COPY_AMOUNT_1")}</label>
            <input id="manager-managermembersaddpaymentmodal-field-1" className="w-full min-h-11 bg-input border border-border-input rounded-xl px-4 py-2.5 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary motion-safe:transition-colors motion-safe:duration-base ease-in-out" data-testid="manager_members-manager-add-payment-modal-input-number"
              type="number"
              disabled={isSubmitting}
              required
              min="1"
              max={MANAGER_MEMBER_MAX_AMOUNT_MAJOR_UNITS}
              step="1"
              value={amount}
              aria-invalid={paymentError ? 'true' : 'false'}
              aria-describedby={paymentError ? 'manager_members-add-payment-modal-error' : undefined}
              onChange={e => setAmount(e.target.value ? Number(e.target.value) : '')}
              placeholder={t("COPY_E_G_1500")}
            />
          </div>

          <div>
            <label htmlFor="manager-managermembersaddpaymentmodal-field-2" className="block text-sm font-medium text-text-primary mb-1.5">{t("COPY_PAYMENT_METHOD_1")}</label>
            <select id="manager-managermembersaddpaymentmodal-field-2" className="w-full min-h-11 bg-input border border-border-input rounded-xl px-4 py-2.5 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary motion-safe:transition-colors motion-safe:duration-base ease-in-out" data-testid="manager_members-manager-add-payment-modal-select-option"
              value={method}
              disabled={isSubmitting}
              onChange={(e) => setMethod(e.target.value)}
            >
              {MEMBER_PAYMENT_METHOD_OPTIONS.map((option) => <option key={option.value} value={option.value} data-testid="manager_members-managermembersaddpaymentmodal-interactive">{t(option.labelKey)}</option>)}
            </select>
          </div>

          <div className="sticky bottom-0 bg-overlay border-t border-border pt-4 flex gap-3 shrink-0">
            <button data-testid="manager_members-manager-add-payment-modal-close-2"
              type="button"
              onClick={handleClose}
              className="flex-1 min-h-11 min-w-11 px-4 py-2.5 text-sm font-semibold text-text-secondary hover:text-primary-text bg-input hover:bg-surface-hover rounded-xl motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            >{t("COPY_CANCEL_2")}</button>
            <button data-testid="manager_members-manager-add-payment-modal-button-submit"
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="min-w-32 min-h-11 flex-1 px-4 py-2.5 text-sm font-semibold text-on-primary bg-primary hover:bg-primary-hover rounded-xl motion-safe:transition-colors motion-safe:transition-transform disabled:opacity-50 disabled:cursor-not-allowed motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
            >
              {isSubmitting ? t("TEXT_RECORDING") : t("TEXT_CONFIRM_PAYMENT")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
