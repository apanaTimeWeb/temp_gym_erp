// RESPONSIBILITY: Renders ManagerMaintenanceRequestsLogIssueModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

import { MAINTENANCE_PRIORITIES, MANAGER_MAINTENANCE_REQUESTS_DEFAULT_PRIORITY } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/constants/manager_maintenance_requests.constants';
import { ManagerMaintenanceRequestsValidationError } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsMutations';
import { CreateMaintenanceTicketSchema } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/schemas/manager_maintenance_requests.schemas';
import type { ManagerMaintenanceRequestsLogIssueModalProps } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests_log_issue_modal.types';
import type { CreateMaintenanceTicketPayload } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests.types';

const MAINTENANCE_FORM_FIELDS = new Set<keyof CreateMaintenanceTicketPayload>([
  'title',
  'equipment',
  'priority',
  'assignedVendor',
  'estimatedCost',
]);


/** Renders the maintenance issue create form and owns only form-local interaction; API/mutation state stays in the feature hook. */
/**
 * @description Renders the `ManagerMaintenanceRequestsLogIssueModal` component for the `maintenance` feature boundary. Owns this component’s presentation/orchestration responsibility and delegates server data and business mutations to the documented hooks/API layer.
 * @dependencies Uses useRef, react-hook-form, zodResolver, and approved dialog focus infrastructure; all business-specific dependencies remain inside the owning feature or approved application infrastructure.
 * @edge-case Preserves the documented loading, empty, error, disabled, keyboard, responsive, and retry/confirmation states without introducing sibling-feature business dependencies.
 */
export function ManagerMaintenanceRequestsLogIssueModal({ onClose, onSubmit, submitError }: ManagerMaintenanceRequestsLogIssueModalProps) {
  const t = useTranslations('MANAGER_MAINTENANCE_REQUESTS');

  const dialogRef = useRef<HTMLDivElement>(null);
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isDirty, isSubmitting } } = useForm<CreateMaintenanceTicketPayload>({
    resolver: zodResolver(CreateMaintenanceTicketSchema),
    defaultValues: { priority: MANAGER_MAINTENANCE_REQUESTS_DEFAULT_PRIORITY },
  });
  const submitFailedFallback = t('COPY_SUBMIT_FAILED');
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(isDirty && !isSubmitting);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: true, onClose: () => void confirmAndClose(onClose) });

  // EFFECT: Maps backend 400 validationErrors and domain errors onto matching RHF fields and root alert once per distinct submitError.
  useEffect(() => {
    if (!submitError) return;
    if (submitError instanceof ManagerMaintenanceRequestsValidationError && submitError.validationErrors?.length) {
      let hasFieldError = false;
      for (const item of submitError.validationErrors) {
        const fieldName = item.field as keyof CreateMaintenanceTicketPayload;
        if (MAINTENANCE_FORM_FIELDS.has(fieldName)) {
          setError(fieldName, { type: 'server', message: item.message });
          hasFieldError = true;
        }
      }
      setError('root', {
        type: 'server',
        message: hasFieldError ? submitError.message : (submitError.validationErrors[0]?.message || submitError.message),
      });
      return;
    }
    setError('root', { type: 'server', message: ManagerInfrastructureGetErrorMessage(submitError, submitFailedFallback) });
  }, [submitError, setError, submitFailedFallback]);

  const handleFormSubmit = async (data: CreateMaintenanceTicketPayload) => {
    clearErrors();
    const success = await onSubmit(data);
    if (success) {
      onClose();
    } else if (!errors.root) {
      setError('root', { message: submitFailedFallback });
    }
  };

  return (
    <div data-testid="manager_maintenance-managermaintenancelogissuemodal-presentation" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-3 sm:p-4 overflow-y-auto" role="presentation">
      <div data-testid="manager_maintenance-managermaintenancelogissuemodal-dialog" ref={dialogRef} tabIndex={-1} className="my-auto bg-overlay w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden rounded-xl shadow-dialog border border-border" role="dialog" aria-modal="true" aria-labelledby="manager-maintenance-create-title" aria-describedby="manager-maintenance-create-description">
        <div className="flex items-center justify-between gap-3 p-5 border-b border-border shrink-0 bg-overlay">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-primary-subtle rounded-lg text-primary-text shrink-0"><Wrench size={18} strokeWidth={2} aria-hidden="true"/></div>
            <div className="min-w-0">
              <h2 id="manager-maintenance-create-title" className="text-lg font-bold text-text-primary truncate">{t("COPY_LOG_MAINTENANCE_ISSUE")}</h2>
              <p id="manager-maintenance-create-description" className="text-sm text-text-secondary">{t("COPY_CAPTURE_ISSUE_PRIORITY_ESTIMATED_COST")}</p>
            </div>
          </div>
          <button className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text hover:bg-primary-subtle rounded-lg motion-safe:transition-colors motion-safe:transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="manager_maintenance-manager-maintenance-log-issue-modal-button-close" type="button" onClick={() => void confirmAndClose(onClose)} aria-label={t("COPY_CLOSE_MAINTENANCE_ISSUE_FORM")} ><X size={18} strokeWidth={2} aria-hidden="true"/></button>
        </div>
        <form data-testid="manager_maintenance-managermaintenancelogissuemodal-form-1" onSubmit={handleSubmit(handleFormSubmit)} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 custom-scrollbar">
          {errors.root && (
            <div role="alert" data-testid="manager_maintenance-log-issue-modal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              {errors.root.message}
            </div>
          )}
          <div>
            <label htmlFor="manager-maintenance-title" className="block text-sm font-medium text-text-secondary mb-1">{t("COPY_ISSUE_TITLE")}</label>
            <input data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-title" id="manager-maintenance-title" maxLength={160} {...register('title')} aria-invalid={errors.title ? 'true' : 'false'} aria-describedby={errors.title ? 'manager-maintenance-title-error' : undefined} placeholder={t("COPY_E_G_TREADMILL_4_WIRE_BROKEN")} className={`w-full min-h-11 bg-input border rounded-lg px-4 py-2 text-sm text-text-primary ${errors.title ? 'border-danger' : 'border-border-input'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`} />
            {errors.title && <p data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-title-error" id="manager-maintenance-title-error" role="alert" className="text-danger-text text-xs mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-maintenance-equipment" className="block text-sm font-medium text-text-secondary mb-1">{t("COPY_EQUIPMENT_AREA")}</label>
            <input data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-equipment" id="manager-maintenance-equipment" maxLength={120} {...register('equipment')} aria-invalid={errors.equipment ? 'true' : 'false'} aria-describedby={errors.equipment ? 'manager-maintenance-equipment-error' : undefined} placeholder={t("COPY_E_G_CARDIO_SECTION")} className={`w-full min-h-11 bg-input border rounded-lg px-4 py-2 text-sm text-text-primary ${errors.equipment ? 'border-danger' : 'border-border-input'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`} />
            {errors.equipment && <p data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-equipment-error" id="manager-maintenance-equipment-error" role="alert" className="text-danger-text text-xs mt-1">{errors.equipment.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-maintenance-vendor" className="block text-sm font-medium text-text-secondary mb-1">{t("COPY_VENDOR")} ({t("COPY_OPTIONAL")})</label>
            <input data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-vendor" id="manager-maintenance-vendor" maxLength={120} {...register('assignedVendor')} aria-invalid={errors.assignedVendor ? 'true' : 'false'} aria-describedby={errors.assignedVendor ? 'manager-maintenance-vendor-error' : undefined} placeholder={t("COPY_E_G_FITTECH_REPAIRS")} className={`w-full min-h-11 bg-input border rounded-lg px-4 py-2 text-sm text-text-primary ${errors.assignedVendor ? 'border-danger' : 'border-border-input'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`} />
            {errors.assignedVendor && <p id="manager-maintenance-vendor-error" role="alert" className="text-danger-text text-xs mt-1">{errors.assignedVendor.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="manager-maintenance-priority" className="block text-sm font-medium text-text-secondary mb-1">{t("COPY_PRIORITY_2")}</label>
              <select data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-priority" id="manager-maintenance-priority" {...register('priority')} aria-invalid={errors.priority ? 'true' : 'false'} aria-describedby={errors.priority ? 'manager-maintenance-priority-error' : undefined} className={`w-full min-h-11 bg-input border rounded-lg px-4 py-2 text-sm text-text-primary ${errors.priority ? 'border-danger' : 'border-border-input'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}>{MAINTENANCE_PRIORITIES.map((priority) => <option key={priority.value} value={priority.value} data-testid="manager_maintenance-managermaintenancelogissuemodal-interactive">{t(priority.labelKey)}</option>)}</select>
              {errors.priority && <p id="manager-maintenance-priority-error" role="alert" className="text-danger-text text-xs mt-1">{errors.priority.message}</p>}
            </div>
            <div>
              <label htmlFor="manager-maintenance-estimated-cost" className="block text-sm font-medium text-text-secondary mb-1">{t("COPY_ESTIMATED_COST")}</label>
              <input data-testid="manager_maintenance-manager-maintenance-log-issue-modal-manager-maintenance-estimated-cost" id="manager-maintenance-estimated-cost" type="number" min="0" max="100000000" step="1" {...register('estimatedCost', { setValueAs: (value) => value === '' || value === null ? undefined : Number(value) })} placeholder={t("COPY_OPTIONAL")} className={`w-full min-h-11 bg-input border rounded-lg px-4 py-2 text-sm text-text-primary ${errors.estimatedCost ? 'border-danger' : 'border-border-input'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`} aria-invalid={errors.estimatedCost ? 'true' : undefined} aria-describedby={errors.estimatedCost ? 'managermaintenancelogissuemodal-estimatedCost-error' : undefined} />
              {errors.estimatedCost && <p id="managermaintenancelogissuemodal-estimatedCost-error" data-testid="manager_maintenance-manager-maintenance-log-issue-modal-status" role="alert" className="text-danger-text text-xs mt-1">{errors.estimatedCost.message}</p>}
            </div>
          </div>
          <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 flex flex-col-reverse sm:flex-row gap-3 shrink-0">
            <button className="flex-1 min-h-11 min-w-11 rounded-lg border border-border-input font-semibold text-text-secondary hover:bg-input motion-safe:transition-colors motion-safe:transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="manager_maintenance-manager-maintenance-log-issue-modal-button-cancel" type="button" onClick={() => void confirmAndClose(onClose)} >{t("COPY_CANCEL")}</button>
            <button data-testid="manager_maintenance-manager-maintenance-log-issue-modal-button-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="min-w-32 flex-1 min-h-11 rounded-lg bg-primary hover:bg-primary-hover text-on-primary font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer">{isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Wrench size={18} strokeWidth={2} aria-hidden="true"/>}<span>{isSubmitting ? t('COPY_LOGGING') : t('COPY_LOG_ISSUE')}</span></button>
          </div>
        </form>
      </div>
    </div>
  );
}
