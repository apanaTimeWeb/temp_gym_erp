// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';
import { useRef } from 'react';
import { Loader2, X, Save } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryLocalEnvConfig';

import { BILLING_CYCLE_CUSTOM } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_billing_cycle.constants';
import { MANAGER_MEMBER_MAX_CUSTOM_DAYS, MANAGER_MEMBER_MAX_AMOUNT_MAJOR_UNITS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_validation.constants';
import { useManagerMembersDirectoryRenewForm } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryRenewForm';
import { ManagerMembersDirectoryFormatCurrency } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryFormatters';


/** @description Renders the ManagerMembersDirectoryRenewModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (5 documented module/import dependencies).. @edge-case Preserves error state, modal lifecycle. */
export default function ManagerMembersDirectoryRenewModal() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const locale = useLocale();

  const { showRenewModal, selectedMember, plans, form, actionType, planId, billingCycle, selectedPlan, calculatedPrice, paymentMethods, cycleLabels, submit, handleClose } = useManagerMembersDirectoryRenewForm();
  const { register, control, formState: { errors, isSubmitting } } = form;
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(showRenewModal && selectedMember), onClose: () => { if (!isSubmitting) handleClose(); } });
  if (!showRenewModal || !selectedMember) return null;
  const submitLabel = isSubmitting
    ? t('TEXT_PROCESSING')
    : actionType === 'renew'
      ? t('TEXT_CONFIRM_RENEWAL')
      : t('TEXT_CONFIRM_UPGRADE');

  return (
    <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-4 overflow-y-auto">
      <div ref={dialogRef} tabIndex={-1} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-xl max-h-dialog-desktop flex flex-col overflow-hidden border border-primary" role="dialog" aria-modal="true" aria-labelledby="managermembersrenewmodal-dialog-title">
        <div className="shrink-0 px-8 py-5 border-b border-border bg-overlay flex items-center justify-between z-20">
          <div><h3 className="text-xl font-bold text-text-primary" id="managermembersrenewmodal-dialog-title">{t("COPY_RENEW_UPGRADE_PLAN")}</h3><p className="text-sm text-text-secondary mt-1">{t("COPY_TEXT")}{selectedMember.name}</p></div>
          <button data-testid="manager_members-manager-renew-modal-close-1" type="button" onClick={handleClose} aria-label={t("COPY_CLOSE_RENEWAL_FORM")} className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-full hover:bg-primary-subtle motion-safe:transition-colors motion-safe:transition-transform text-text-secondary hover:text-primary-text motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"><X size={18} strokeWidth={2} aria-hidden="true"/></button>
        </div>
        <form data-testid="manager_members-managermembersrenewmodal-form-1" noValidate onSubmit={submit} className="p-8 overflow-y-auto flex-1 min-h-0 custom-scrollbar">
          {errors.root?.message && (
            <p role="alert" data-testid="manager_members-renew-modal-root-error" className="mb-4 rounded-xl border border-danger bg-danger-bg px-4 py-2.5 text-xs font-medium text-danger-text">
              {String(errors.root.message)}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <fieldset className="sm:col-span-2 flex gap-4 p-1.5 bg-input rounded-xl border border-border w-fit">
              <legend className="sr-only">{t("COPY_MEMBERSHIP_ACTION")}</legend>
              <label data-testid="manager_members-manager-renew-modal-label-field-1" className={`flex-1 min-h-11 flex items-center justify-center text-center cursor-pointer px-4 py-1.5 rounded-lg text-sm font-semibold motion-safe:transition-colors motion-safe:duration-base ease-in-out ${actionType === 'renew' ? 'bg-primary-subtle text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'}`}><input data-testid="manager_members-manager-renew-modal-input-radio-select-1" type="radio" value="renew" {...register('actionType')} className="sr-only focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />{t("COPY_RENEW_PLAN_2")}</label>
              <label data-testid="manager_members-manager-renew-modal-label-field-2" className={`flex-1 min-h-11 flex items-center justify-center text-center cursor-pointer px-4 py-1.5 rounded-lg text-sm font-semibold motion-safe:transition-colors motion-safe:duration-base ease-in-out ${actionType === 'upgrade' ? 'bg-primary-subtle text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'}`}><input data-testid="manager_members-manager-renew-modal-input-radio-select-2" type="radio" value="upgrade" {...register('actionType')} className="sr-only focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" />{t("COPY_UPGRADE_PLAN")}</label>
            </fieldset>
            <div><label className="block text-sm font-medium text-text-secondary mb-1.5">{t("COPY_PLAN_2")}</label><Controller name="planId" control={control} render={({ field }) => <ManagerSearchableDropdown ariaLabel={t("COPY_PLAN_2")} ariaInvalid={Boolean(errors.planId)} ariaDescribedBy={errors.planId ? 'managermembersrenewmodal-planId-error' : undefined} dataTestId="manager_members-managermembersrenewmodal-managersearchabledropdown-1" options={plans.map((plan) => ({ value: String(plan.id), label: plan.name }))} value={field.value} onChange={field.onChange} placeholder={t("COPY_SELECT_PLAN_1")}  data-testid="manager_members-managermembersrenewmodal-searchable-dropdown-1"/>} />{errors.planId && <p id="managermembersrenewmodal-planId-error" role="alert" className="text-danger-text text-xs mt-1">{errors.planId.message}</p>}</div>
            <div><label className="block text-sm font-medium text-text-secondary mb-1.5">{t("COPY_BILLING_CYCLE_1")}</label><Controller name="billingCycle" control={control} render={({ field }) => <ManagerSearchableDropdown ariaLabel={t("COPY_BILLING_CYCLE_1")} ariaInvalid={Boolean(errors.billingCycle)} ariaDescribedBy={errors.billingCycle ? 'managermembersrenewmodal-billingCycle-error' : undefined} dataTestId="manager_members-managermembersrenewmodal-managersearchabledropdown-2" value={field.value} onChange={field.onChange} options={Object.entries(cycleLabels).map(([value, labelKey]) => ({ value, label: t(labelKey) }))}  data-testid="manager_members-managermembersrenewmodal-searchable-dropdown-2"/>} />{errors.billingCycle && <p id="managermembersrenewmodal-billingCycle-error" role="alert" className="text-danger-text text-xs mt-1">{errors.billingCycle.message}</p>}</div>
            {billingCycle === BILLING_CYCLE_CUSTOM && <div className="sm:col-span-2"><label htmlFor="manager-renew-custom-days" className="block text-sm font-medium text-text-secondary mb-1.5">{t("COPY_CUSTOM_DAYS_2")}</label><input data-testid="manager_members-manager-renew-modal-manager-renew-custom-days" id="manager-renew-custom-days" type="number" min="1" max={MANAGER_MEMBER_MAX_CUSTOM_DAYS} step="1" {...register('customDays', { valueAsNumber: true })} className="w-full min-h-11 border rounded-xl px-4 py-3 text-sm bg-input text-text-primary border-border-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-invalid={errors.customDays ? 'true' : 'false'} aria-describedby={errors.customDays ? 'managermembersrenewmodal-customDays-error' : undefined} />{errors.customDays && <p id="managermembersrenewmodal-customDays-error" role="alert" className="text-danger-text text-xs mt-1">{errors.customDays.message}</p>}</div>}
            {planId && (
              <div className="sm:col-span-2 bg-primary-subtle rounded-xl p-4 text-sm border border-border flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-text-primary">
                    {actionType === 'renew' ? t('TEXT_RENEWAL_LABEL') : t('TEXT_UPGRADE_LABEL')}{t("COPY_PRICE")}
                  </span>
                  <span className="text-text-primary font-bold">
                    {ManagerMembersDirectoryFormatCurrency(calculatedPrice, ManagerEnvConfig.currencyCode, locale)}
                  </span>
                </div>
                {selectedPlan && (Boolean(selectedPlan.taxRate) || Boolean(selectedPlan.ptSessionsIncluded) || selectedPlan.freezeAllowed !== undefined) && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border text-xs">
                    {Boolean(selectedPlan.taxRate && selectedPlan.taxRate > 0) && (
                      <span className="bg-input px-2 py-0.5 rounded font-medium text-text-primary border border-border">
                        {t('COPY_TAX_GST', { rate: selectedPlan.taxRate ?? 0 })}
                      </span>
                    )}
                    {Boolean(selectedPlan.ptSessionsIncluded) && (
                      <span className="bg-input px-2 py-0.5 rounded font-medium text-text-primary border border-border">
                        {t('COPY_PT_SESSIONS_INCLUDED', { count: selectedPlan.ptSessionsIncluded ?? 0 })}
                      </span>
                    )}
                    {selectedPlan.freezeAllowed !== undefined && (
                      <span className="bg-input px-2 py-0.5 rounded font-medium text-text-primary border border-border">
                        {selectedPlan.freezeAllowed ? t('COPY_FREEZE_PERMITTED') : t('COPY_NO_FREEZE')}
                      </span>
                    )}
                  </div>
                )}
                {!selectedPlan && <span className="sr-only">{t("COPY_SELECTED_PLAN_DETAILS_UNAVAILABLE")}</span>}
              </div>
            )}
            <div><label htmlFor="manager-renew-paid" className="block text-sm font-medium text-text-secondary mb-1.5">{t("COPY_AMOUNT_PAID_1")}</label><input data-testid="manager_members-manager-renew-modal-manager-renew-paid" id="manager-renew-paid" type="number" min="0" max={MANAGER_MEMBER_MAX_AMOUNT_MAJOR_UNITS} step="0.01" {...register('paidAmount', { valueAsNumber: true })} className="w-full min-h-11 border rounded-xl px-4 py-3 text-sm bg-input text-text-primary border-border-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-invalid={errors.paidAmount ? 'true' : 'false'} aria-describedby={errors.paidAmount ? 'managermembersrenewmodal-paidAmount-error' : undefined} />{errors.paidAmount && <p id="managermembersrenewmodal-paidAmount-error" role="alert" className="text-danger-text text-xs mt-1">{errors.paidAmount.message}</p>}</div>
            <div><label className="block text-sm font-medium text-text-secondary mb-1.5">{t("COPY_PAYMENT_METHOD_2")}</label><Controller name="paymentMethod" control={control} render={({ field }) => <ManagerSearchableDropdown ariaLabel={t("COPY_PAYMENT_METHOD_2")} ariaInvalid={Boolean(errors.paymentMethod)} ariaDescribedBy={errors.paymentMethod ? 'managermembersrenewmodal-paymentMethod-error' : undefined} dataTestId="manager_members-managermembersrenewmodal-managersearchabledropdown-3" value={field.value} onChange={field.onChange} options={paymentMethods.map((option) => ({ value: option.value, label: t(option.labelKey) }))}  data-testid="manager_members-managermembersrenewmodal-searchable-dropdown-3"/>} />{errors.paymentMethod && <p id="managermembersrenewmodal-paymentMethod-error" role="alert" className="text-danger-text text-xs mt-1">{errors.paymentMethod.message}</p>}</div>
            <div className="sm:col-span-2 pt-4 border-t border-border"><label htmlFor="manager-renew-expiry" className="block text-sm font-medium text-text-secondary mb-1.5">{t("COPY_NEW_EXPIRY_DATE")}</label><input data-testid="manager_members-manager-renew-modal-manager-renew-expiry" id="manager-renew-expiry" type="date" {...register('newExpiryDate')} readOnly aria-readonly="true" className="w-full min-h-11 border border-dashed rounded-xl px-4 py-3 text-sm font-bold bg-success-bg text-success-text border-success cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" /><p className="text-xs text-text-secondary mt-1">{t("COPY_CALCULATED_SELECTED_PLAN_BILLING_CYCLE")}</p></div>
          </div>
          <div className="sticky bottom-0 bg-overlay flex flex-col sm:flex-row justify-end gap-3 mt-8 pt-4 border-t border-border shrink-0 z-10"><button data-testid="manager_members-manager-renew-modal-close-2" type="button" onClick={handleClose} className="min-h-11 min-w-11 px-6 py-2.5 text-sm font-semibold rounded-xl border border-border-input text-text-secondary hover:bg-primary-subtle hover:text-primary-text motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer">{t("COPY_CANCEL_5")}</button><button data-testid="manager_members-manager-renew-modal-button-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="min-w-40 min-h-11 px-8 py-2.5 rounded-xl text-sm font-bold text-on-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed bg-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer">{isSubmitting ? <Loader2 size={18} strokeWidth={2} className="text-on-primary motion-safe:animate-spin" aria-hidden="true" /> : <Save size={18} strokeWidth={2} aria-hidden="true"/>} {submitLabel}</button></div>
        </form>
      </div>
    </div>
  );
}
