// RESPONSIBILITY: Renders ManagerInquiriesPipelineConvertLeadModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { X, Save, ExternalLink, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { MANAGER_INQUIRIES_PIPELINE_ROUTES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import ManagerInquiriesPipelineConvertLeadForm from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineConvertLeadForm';
import ManagerInquiriesPipelineConvertLeadSuccess from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineConvertLeadSuccess';
import { useManagerInquiriesPipelineConvertLeadForm } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineConvertLeadForm';

/** @description Modal wrapper for lead conversion with focus trapping, plan snapshot error recovery, and root server error display. */
export default function ManagerInquiriesPipelineConvertLeadModal() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);

  const { activeLead, plans, plansLoading, plansError, refetchPlans, form, planId, billingCycle, customDays, saving, successData, submit, handleClose, closeConvert } = useManagerInquiriesPipelineConvertLeadForm();
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(activeLead) && !successData, onClose: handleClose });
  if (!activeLead) return null;

  const handleOpenInDirectory = () => {
    handleClose();
    const params = new URLSearchParams();
    params.set('action', 'add_member');
    if (activeLead.name) params.set('name', activeLead.name);
    if (activeLead.phone) params.set('phone', (activeLead.phone || '').replace(/[\s-]/g, ''));
    if (activeLead.email) params.set('email', activeLead.email);
    if (activeLead.notes) params.set('notes', activeLead.notes);
    if (activeLead.interest) params.set('plan', activeLead.interest);
    router.push(`${MANAGER_INQUIRIES_PIPELINE_ROUTES.UI.MEMBERS_DIRECTORY}?${params.toString()}`);
  };

  if (successData) {
    return <ManagerInquiriesPipelineConvertLeadSuccess successData={successData} closeConvert={closeConvert} />;
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop overflow-y-auto">
      <div ref={dialogRef} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-xl overflow-hidden border border-border max-h-dialog-desktop flex flex-col" role="dialog" aria-modal="true" aria-labelledby="managerinquiriesconvertleadmodal-dialog-title">
        <div className="shrink-0 bg-overlay px-6 py-4 border-b border-border flex items-center justify-between z-10 rounded-t-2xl">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-text-primary break-words" id="managerinquiriesconvertleadmodal-dialog-title">{t("COPY_CONVERT_MEMBER_1")}</h3>
            <p className="text-xs text-text-secondary mt-0.5">{t("COPY_COMPLETE_ADMISSION")}{activeLead.name}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleOpenInDirectory}
              data-testid="manager_inquiries-convert-lead-modal-button-directory"
              title={t('COPY_FULL_ENROLLMENT_TITLE')}
              className="min-h-11 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-text-secondary hover:text-primary-text hover:bg-primary-subtle motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline">{t('COPY_FULL_ENROLLMENT_FORM')}</span>
            </button>
            <button data-testid="manager_inquiries-convert-lead-modal-close-1" type="button" onClick={handleClose} aria-label={t("COPY_CLOSE_CONVERSION_FORM")} className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-full hover:bg-primary-subtle text-text-secondary motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer">
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
        <form noValidate data-testid="manager_inquiries-managerinquiriesconvertleadmodal-form-1" onSubmit={submit} className="overflow-y-auto flex-1 min-h-0 custom-scrollbar p-6 flex flex-col gap-4">
          {form.formState.errors.root?.message && (
            <p role="alert" data-testid="manager_inquiries-convert-lead-modal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {form.formState.errors.root.message}
            </p>
          )}
          {plansError ? (
            <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-danger-text">{t('COPY_ERROR_LOAD_PLANS')}</p>
              <button
                type="button"
                onClick={() => void refetchPlans()}
                className="min-h-11 min-w-11 shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('COPY_TRY_AGAIN')}</span>
              </button>
            </div>
          ) : plansLoading ? (
            <div className="h-64 rounded-xl bg-skeleton-base motion-safe:animate-pulse" aria-busy="true" aria-label={t("COPY_LOADING_MEMBERSHIP_PLANS")} />
          ) : (
            <ManagerInquiriesPipelineConvertLeadForm useFormReturn={form} plans={plans} watchPlanId={planId} watchBillingCycle={billingCycle} watchCustomDays={customDays} />
          )}
          <div className="sticky bottom-0 bg-overlay flex flex-col sm:flex-row gap-3 pt-4 border-t border-border mt-2 shrink-0 z-10">
            <button data-testid="manager_inquiries-convert-lead-modal-close-2" type="button" onClick={handleClose} className="min-h-11 min-w-11 flex-1 py-2.5 border border-border-input rounded-xl text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer">{t("COPY_CANCEL_2")}</button>
            <button data-testid="manager_inquiries-convert-lead-modal-button-submit" type="submit" disabled={form.formState.isSubmitting || plansLoading || saving || plansError} aria-busy={form.formState.isSubmitting || saving} className="min-h-11 min-w-40 flex-1 py-2.5 rounded-xl text-sm font-bold bg-primary text-on-primary hover:bg-primary-hover flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer">{form.formState.isSubmitting || saving ? t('COPY_SAVING') : <><Save size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_CONVERT_INQUIRY")}</>}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
