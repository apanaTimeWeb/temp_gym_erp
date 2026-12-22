// RESPONSIBILITY: Renders the Create/Edit Affiliate modal form with RHF v7 validation, unsaved-changes guard, and dialog a11y.
'use client';

import { useId } from 'react';

import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FieldErrors } from 'react-hook-form';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import { SUPERADMIN_AFFILIATE_MODAL_FIELDS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';
import { useSuperadminAffiliatesManagementDialogA11y } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementDialogA11y';
import { useSuperadminAffiliatesManagementUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementUnsavedChangesGuard';

import type { AffiliateFormData } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';
import type { SuperadminAffiliatesAffiliateModalProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_affiliate_modal.types';

/**
 * @description Renders Create/Edit Affiliate modal form with focus trap, Esc dismissal confirmation, and inline server/client error mapping.
 * @dependencies Uses RHF v7 form prop, useConfirm(), useSuperadminAffiliatesManagementDialogA11y, and semantic theme tokens.
 * @edge-case Keeps Submit enabled during invalid states and focuses/scrolls to first invalid input on failed submit.
 */
export function SuperadminAffiliatesAffiliateModal({
  isOpen,
  onClose,
  form,
  onSubmit,
  isEdit = false,
  isMutating = false,
}: SuperadminAffiliatesAffiliateModalProps) {
  const t = useTranslations('superadmin_affiliates');
  const titleId = useId();
  const { confirm } = useConfirm();
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = form;

  useSuperadminAffiliatesManagementUnsavedChangesGuard(
    isOpen && isDirty && !isMutating,
    t('ui.unsaved_affiliate_changes'),
  );

  const requestClose = async () => {
    if (isMutating || isSubmitting) return;
    if (isDirty) {
      let approved = false;
      try { approved = await confirm({ title: t('ui.discard_affiliate_changes_title'), message: t('ui.unsaved_affiliate_changes'), type: 'warning', confirmText: t('ui.discard_changes'), cancelText: t('ui.cancel_1821b90') }); } catch { return; }
      if (!approved) return;
    }
    onClose();
  };

  const dialogRef = useSuperadminAffiliatesManagementDialogA11y(isOpen, () => {
    void requestClose();
  });

  if (!isOpen) return null;

  const isBusy = isMutating || isSubmitting;

  const handleInvalidSubmit = (fieldErrors: FieldErrors<AffiliateFormData>) => {
    const firstInvalid = SUPERADMIN_AFFILIATE_MODAL_FIELDS.find((field) => Boolean(fieldErrors[field]));
    if (!firstInvalid) return;
    setFocus(firstInvalid);
    if (typeof document !== 'undefined') {
      const el = document.querySelector(`[name="${firstInvalid}"]`);
      if (el instanceof HTMLElement && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  };

  const inputBaseClass =
    'min-h-11 w-full px-4 py-2.5 bg-input border rounded-lg text-sm text-text-primary focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus:border-border-focus motion-safe:transition-colors motion-safe:duration-base';

  let submitLabel = t('ui.save_partner_1fb36ea');
  if (isEdit) submitLabel = t('ui.save_changes_8cb69e1');
  if (isBusy) submitLabel = t('ui.saving');

  return (
    <div
      className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center overflow-y-auto p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-dialog"
      ref={dialogRef}
    >
      <div className="bg-overlay border border-border rounded-xl w-full max-w-md shadow-dialog my-auto max-h-dialog-desktop flex flex-col">
        <div className="flex shrink-0 items-center justify-between px-6 py-5 border-b border-border">
          <h2 id={titleId} className="text-section-title font-bold text-text-primary">
            {isEdit ? t('ui.edit_affiliate_partner_9e771fe') : t('ui.add_affiliate_partner_4c94707')}
          </h2>
          <button
            type="button"
            onClick={() => void requestClose()}
            aria-label={t('ui.close_dialog')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-md motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-action1"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit, handleInvalidSubmit)}
          noValidate
          aria-busy={isBusy}
          className="min-h-0 flex-1 flex flex-col"
          data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-superadmin_affiliates-superadminaffiliatemodal-form-submit"
        >
          <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-5">
            {errors.root?.server?.message ? (
              <p role="alert" className="rounded-md border border-danger-text bg-danger-bg p-3 text-sm text-danger-text">
                {String(errors.root.server.message)}
              </p>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="superadmin-affiliate-name" className="text-sm font-semibold text-text-secondary">
                {t('ui.partner_name_d78e689')}{' '}
                <span className="text-danger-text" aria-hidden="true">
                  {t('ui.text_3389dae3')}
                </span>
              </label>
              <input
                id="superadmin-affiliate-name"
                {...register('name')}
                required
                aria-required="true"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'superadmin-affiliate-name-error' : undefined}
                className={`${inputBaseClass} ${errors.name ? 'border-danger-text' : 'border-border-input'}`}
                placeholder={t('ui.e_g_fitness_gurus_llc_72bb9f6')}
                data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-control"
              />
              {errors.name && (
                <span id="superadmin-affiliate-name-error" className="text-xs text-danger-text" role="alert">
                  {errors.name.type === 'server'
                    ? String(errors.name.message)
                    : errors.name.message
                      ? t(String(errors.name.message))
                      : t('validation.invalid')}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="superadmin-affiliate-email" className="text-sm font-semibold text-text-secondary">
                {t('ui.email_address_07a7614')}{' '}
                <span className="text-danger-text" aria-hidden="true">
                  {t('ui.text_3389dae3')}
                </span>
              </label>
              <input
                id="superadmin-affiliate-email"
                type="email"
                {...register('email')}
                required
                aria-required="true"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'superadmin-affiliate-email-error' : undefined}
                className={`${inputBaseClass} ${errors.email ? 'border-danger-text' : 'border-border-input'}`}
                placeholder={t('ui.partner_example_com_7901a9c')}
                data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliate-modal-control-2"
              />
              {errors.email && (
                <span id="superadmin-affiliate-email-error" className="text-xs text-danger-text" role="alert">
                  {errors.email.type === 'server'
                    ? String(errors.email.message)
                    : errors.email.message
                      ? t(String(errors.email.message))
                      : t('validation.invalid')}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="superadmin-affiliate-referral-code" className="text-sm font-semibold text-text-secondary">
                {t('ui.custom_referral_code_bc8f181')}{' '}
                <span className="text-danger-text" aria-hidden="true">
                  {t('ui.text_3389dae3')}
                </span>
              </label>
              <input
                id="superadmin-affiliate-referral-code"
                {...register('referralCode')}
                required
                aria-required="true"
                aria-invalid={Boolean(errors.referralCode)}
                aria-describedby={errors.referralCode ? 'superadmin-affiliate-referral-code-error' : undefined}
                className={`${inputBaseClass} font-mono uppercase ${
                  errors.referralCode ? 'border-danger-text' : 'border-border-input'
                }`}
                placeholder={t('ui.e_g_partner2026_19b351b')}
                data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliate-modal-control-3"
              />
              {errors.referralCode && (
                <span id="superadmin-affiliate-referral-code-error" className="text-xs text-danger-text" role="alert">
                  {errors.referralCode.type === 'server'
                    ? String(errors.referralCode.message)
                    : errors.referralCode.message
                      ? t(String(errors.referralCode.message))
                      : t('validation.invalid')}
                </span>
              )}
              <p className="text-xs text-text-secondary">
                {t('ui.superadmin_gyms_using_this_code_at_checkout_will_be_tracked_b3e726e')}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="superadmin-affiliate-commission" className="text-sm font-semibold text-text-secondary">
                {t('ui.commission_rate')}
              </label>
              <input
                id="superadmin-affiliate-commission"
                type="number"
                min="0"
                max="100"
                step="0.5"
                {...register('commissionRate', { valueAsNumber: true })}
                aria-invalid={Boolean(errors.commissionRate)}
                aria-describedby={errors.commissionRate ? 'superadmin-affiliate-commission-error' : undefined}
                className={`${inputBaseClass} ${errors.commissionRate ? 'border-danger-text' : 'border-border-input'}`}
                placeholder="10"
              />
              {errors.commissionRate && (
                <span id="superadmin-affiliate-commission-error" className="text-xs text-danger-text" role="alert">
                  {errors.commissionRate.type === 'server'
                    ? String(errors.commissionRate.message)
                    : errors.commissionRate.message
                      ? t(String(errors.commissionRate.message))
                      : t('validation.invalid')}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="superadmin-affiliate-payout" className="text-sm font-semibold text-text-secondary">
                {t('ui.payout_details')}
              </label>
              <input
                id="superadmin-affiliate-payout"
                type="text"
                maxLength={200}
                {...register('payoutDetails')}
                aria-invalid={Boolean(errors.payoutDetails)}
                aria-describedby={errors.payoutDetails ? 'superadmin-affiliate-payout-error' : undefined}
                className={`${inputBaseClass} font-mono ${
                  errors.payoutDetails ? 'border-danger-text' : 'border-border-input'
                }`}
                placeholder={t('ui.payout_details_placeholder')}
              />
              {errors.payoutDetails && (
                <span id="superadmin-affiliate-payout-error" className="text-xs text-danger-text" role="alert">
                  {errors.payoutDetails.type === 'server'
                    ? String(errors.payoutDetails.message)
                    : errors.payoutDetails.message
                      ? t(String(errors.payoutDetails.message))
                      : t('validation.invalid')}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap shrink-0 justify-end gap-3 p-5 border-t border-border">
            <button
              type="button"
              onClick={() => void requestClose()}
              className="min-h-11 px-5 py-2.5 bg-transparent border border-border hover:bg-surface-hover text-text-primary font-medium rounded-lg motion-safe:transition-colors motion-safe:duration-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
              data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-cancel"
            >
              {t('ui.cancel_1821b90')}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-medium rounded-lg motion-safe:transition-colors motion-safe:duration-base text-sm disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
              data-testid="superadmin_affiliates-superadmin-affiliates-affiliate-modal-affiliates-affiliate-modal-action3"
            >
              {isBusy && (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              )}
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
