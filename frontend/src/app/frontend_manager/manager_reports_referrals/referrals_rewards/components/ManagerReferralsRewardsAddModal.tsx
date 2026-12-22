// RESPONSIBILITY: Renders ManagerReferralsRewardsAddModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { X, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerReferralsRewardsForm } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/hooks/useManagerReferralsRewardsForm';
import type { ManagerReferralFormValues } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/types/manager_referrals_rewards_form.types';


/** @description Renders the manual referral modal using the dedicated Referral form hook. @dependencies Local dependencies are owned by this feature module (2 documented module/import dependencies).. @edge-case Preserves error state, modal lifecycle. */
export default function ManagerReferralsRewardsAddModal() {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');

  const { isAddModalOpen, isCreating, form, submit, handleClose } = useManagerReferralsRewardsForm();
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: isAddModalOpen, onClose: handleClose });
  if (!isAddModalOpen) return null;
  const submitPending = isCreating || form.formState.isSubmitting;
  const fields: Array<[keyof ManagerReferralFormValues, string]> = [['referrerName', 'TEXT_FIELD_MEMBER_NAME'], ['referrerId', 'TEXT_FIELD_MEMBER_ID'], ['refereeName', 'TEXT_FIELD_INQUIRY_NAME'], ['refereePhone', 'TEXT_FIELD_PHONE_NUMBER']];
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm overflow-y-auto">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="manager-referrals-add-dialog-title" className="my-auto bg-overlay border border-border w-full max-w-md rounded-xl shadow-dialog flex flex-col max-h-dialog-desktop overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border bg-overlay shrink-0">
          <h2 id="manager-referrals-add-dialog-title" className="text-lg font-bold text-text-primary">{t("COPY_LOG_NEW_REFERRAL_1")}</h2>
          <button data-testid="manager_referrals-manager-referrals-main-close-1" type="button" disabled={submitPending} aria-label={t("COPY_CLOSE_REFERRAL_FORM")} onClick={handleClose} className="p-1 text-text-secondary min-h-11 min-w-11 inline-flex items-center justify-center rounded-md hover:bg-surface-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form data-testid="manager_referrals-managerreferralsaddmodal-form-1" id="manager-referral-form" noValidate onSubmit={submit} className="p-4 overflow-y-auto min-h-0 flex-1 space-y-4 custom-scrollbar">
          {form.formState.errors.root?.message && (
            <p role="alert" data-testid="manager_referrals-add-modal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {String(form.formState.errors.root.message)}
            </p>
          )}
          {fields.map(([field, labelKey], mapIndex) => {
            const error = form.formState.errors[field];
            const errorId = `manager-referral-${String(field)}-error`;
            const maxLength = field === 'refereePhone' ? 16 : field === 'referrerId' ? 64 : 120;
            return (
              <div key={field}>
                <label htmlFor={`manager-referral-${String(field)}`} className="block text-sm font-medium text-text-primary mb-1">{t(labelKey)} *</label>
                <input
                  data-testid={`manager_referrals-referrals-managerreferralsaddmodal-input-log-new-referral-${mapIndex}`}
                  id={`manager-referral-${String(field)}`}
                  type={field === 'refereePhone' ? 'tel' : 'text'}
                  maxLength={maxLength}
                  autoComplete="off"
                  aria-invalid={error ? 'true' : 'false'}
                  aria-describedby={error ? errorId : undefined}
                  {...form.register(field)}
                  className="min-h-11 w-full px-3 py-2 bg-input border border-border-input rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                />
                {error && <p id={errorId} data-testid={`manager_referrals-add-modal-${String(field)}-error`} role="alert" className="text-xs text-danger-text mt-1">{String(error.message ?? '')}</p>}
              </div>
            );
          })}
        </form>
        <div className="p-4 border-t border-border bg-overlay flex justify-end gap-2 shrink-0">
          <button data-testid="manager_referrals-manager-referrals-main-close-2" type="button" onClick={handleClose} disabled={submitPending} className="min-h-11 px-4 py-2 text-sm font-medium text-text-secondary rounded-lg border border-border-input hover:bg-surface-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">{t("COPY_CANCEL")}</button>
          <button data-testid="manager_referrals-manager-referrals-main-button-submit" type="submit" form="manager-referral-form" disabled={submitPending} aria-busy={submitPending} className="min-h-11 min-w-32 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary hover:bg-primary-hover rounded-lg text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer">
            {submitPending ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : t('COPY_SAVE_REFERRAL')}
          </button>
        </div>
      </div>
    </div>
  );
}
