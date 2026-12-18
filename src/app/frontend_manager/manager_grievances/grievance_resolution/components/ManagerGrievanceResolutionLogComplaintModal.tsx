// RESPONSIBILITY: Renders ManagerGrievanceResolutionLogComplaintModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useCallback, useEffect, useRef } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Frown, Loader2, MessageSquare, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

import { GRIEVANCE_CATEGORIES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/constants/manager_grievance_resolution.constants';
import { CreateGrievanceTicketSchema } from '@/app/frontend_manager/manager_grievances/grievance_resolution/schemas/manager_grievance_resolution.schemas';
import type { ManagerGrievanceResolutionLogComplaintModalProps } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution_log_complaint_modal.types';
import type { CreateGrievanceTicketPayload } from '@/app/frontend_manager/manager_grievances/grievance_resolution/types/manager_grievance_resolution.types';

const GRIEVANCE_FORM_FIELDS = new Set<keyof CreateGrievanceTicketPayload>(['memberName', 'category', 'issue']);

/**
 * @description Renders the `ManagerGrievanceResolutionLogComplaintModal` component for the `grievance` feature boundary. Owns this component’s presentation/orchestration responsibility and delegates server data and business mutations to the documented hooks/API layer.
 * @dependencies Uses useRef, react-hook-form, zodResolver, and approved dialog focus infrastructure; all business-specific dependencies remain inside the owning feature or approved application infrastructure.
 * @edge-case Maps backend 400 validationErrors inline onto fields and surfaces root errors inside an accessible alert without losing dirty drafts on retry.
 */
export function ManagerGrievanceResolutionLogComplaintModal({ onClose, onSubmit, submitError }: ManagerGrievanceResolutionLogComplaintModalProps) {
  const t = useTranslations('MANAGER_GRIEVANCE_RESOLUTION');

  const dialogRef = useRef<HTMLDivElement>(null);
  const handledErrorRef = useRef<unknown>(null);
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isDirty, isSubmitting } } = useForm<CreateGrievanceTicketPayload>({
    resolver: zodResolver(CreateGrievanceTicketSchema),
    defaultValues: { category: 'OTHER' },
  });
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(isDirty && !isSubmitting);
  const handleClose = useCallback(() => {
    void confirmAndClose(onClose);
  }, [confirmAndClose, onClose]);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: true, onClose: handleClose });

  // Effect dependency audit: deduplicates on distinct submitError identity so unstable translator references never loop setError.
  useEffect(() => {
    if (!submitError) {
      handledErrorRef.current = null;
      return;
    }
    if (handledErrorRef.current === submitError) return;
    handledErrorRef.current = submitError;
    if (submitError instanceof ManagerInfrastructureDomainError && 'validationErrors' in submitError && Array.isArray(submitError.validationErrors)) {
      for (const item of submitError.validationErrors) {
        if (item && typeof item.field === 'string' && typeof item.message === 'string' && GRIEVANCE_FORM_FIELDS.has(item.field as keyof CreateGrievanceTicketPayload)) {
          setError(item.field as keyof CreateGrievanceTicketPayload, { type: 'server', message: item.message });
        }
      }
    }
    setError('root', { type: 'server', message: ManagerInfrastructureGetErrorMessage(submitError, t('TEXT_GENERIC_ERROR')) });
  }, [submitError, setError, t]);

  const handleFormSubmit = async (data: CreateGrievanceTicketPayload) => {
    clearErrors('root');
    const success = await onSubmit(data);
    if (success) onClose();
  };

  return (
    <div data-testid="manager_grievance-managergrievancelogcomplaintmodal-presentation" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-3 sm:p-4 overflow-y-auto" role="presentation">
      <div data-testid="manager_grievance-managergrievancelogcomplaintmodal-dialog" ref={dialogRef}
        className="my-auto bg-overlay w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden rounded-xl shadow-dialog border border-border"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-grievance-create-title"
        aria-describedby="manager-grievance-create-description"
      >
        <div className="flex items-center justify-between gap-3 p-5 border-b border-border shrink-0 bg-overlay">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-primary-subtle rounded-lg text-primary shrink-0"><MessageSquare size={18} strokeWidth={2} aria-hidden="true" /></div>
            <div className="min-w-0">
              <h2 id="manager-grievance-create-title" className="text-lg font-bold text-text-primary truncate">{t('COPY_LOG_MEMBER_COMPLAINT')}</h2>
              <p id="manager-grievance-create-description" className="text-sm text-text-secondary">{t('COPY_RECORD_COMPLAINT_FOLLOW_UP_RESOLUTION')}</p>
            </div>
          </div>
          <button
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary hover:bg-primary-subtle rounded-lg motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
            data-testid="manager_grievance-manager-grievance-log-complaint-modal-button-close"
            type="button"
            onClick={handleClose}
            aria-label={t('COPY_CLOSE_COMPLAINT_FORM')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form data-testid="manager_grievance-managergrievancelogcomplaintmodal-form-1" onSubmit={handleSubmit(handleFormSubmit)} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 custom-scrollbar">
          {errors.root?.message && (
            <p role="alert" data-testid="manager_grievance-log-complaint-modal-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
              {errors.root.message}
            </p>
          )}
          <div>
            <label htmlFor="manager-grievance-member-name" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_MEMBER_NAME')}</label>
            <input data-testid="manager_grievance-manager-grievance-log-complaint-modal-manager-grievance-member-name" id="manager-grievance-member-name" {...register('memberName')} aria-invalid={errors.memberName ? 'true' : 'false'} aria-describedby={errors.memberName ? 'manager-grievance-member-name-error' : undefined} className="w-full min-h-11 bg-input border border-border-input rounded-lg px-4 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" placeholder={t('COPY_E_G_RAHUL_SHARMA')} />
            {errors.memberName && <p data-testid="manager_grievance-manager-grievance-log-complaint-modal-manager-grievance-member-name-error" id="manager-grievance-member-name-error" role="alert" className="text-danger-text text-xs mt-1">{errors.memberName.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-grievance-category" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_CATEGORY')}</label>
            <select data-testid="manager_grievance-manager-grievance-log-complaint-modal-manager-grievance-category" id="manager-grievance-category" {...register('category')} aria-invalid={errors.category ? 'true' : 'false'} aria-describedby={errors.category ? 'manager-grievance-category-error' : undefined} className="w-full min-h-11 bg-input border border-border-input rounded-lg px-4 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {GRIEVANCE_CATEGORIES.map((category) => <option key={category.value} value={category.value} data-testid={`manager_grievance-log-complaint-category-option-${category.value}`}>{t(category.labelKey)}</option>)}
            </select>
            {errors.category && <p id="manager-grievance-category-error" role="alert" className="text-danger-text text-xs mt-1">{errors.category.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-grievance-issue" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_ISSUE_DESCRIPTION')}</label>
            <textarea data-testid="manager_grievance-manager-grievance-log-complaint-modal-manager-grievance-issue" id="manager-grievance-issue" {...register('issue')} aria-invalid={errors.issue ? 'true' : 'false'} aria-describedby={errors.issue ? 'manager-grievance-issue-error' : undefined} placeholder={t('COPY_WHAT_HAPPENED')} className="w-full min-h-28 resize-none bg-input border border-border-input rounded-lg px-4 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            {errors.issue && <p data-testid="manager_grievance-manager-grievance-log-complaint-modal-manager-grievance-issue-error" id="manager-grievance-issue-error" role="alert" className="text-danger-text text-xs mt-1">{errors.issue.message}</p>}
          </div>
          <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 flex flex-col-reverse sm:flex-row gap-3 shrink-0">
            <button
              className="flex-1 min-h-11 min-w-11 rounded-lg border border-border-input font-semibold text-text-secondary hover:bg-input motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
              data-testid="manager_grievance-manager-grievance-log-complaint-modal-button-cancel"
              type="button"
              onClick={handleClose}
            >
              {t('COPY_CANCEL_1')}
            </button>
            <button
              data-testid="manager_grievance-manager-grievance-log-complaint-modal-button-submit"
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="min-w-32 flex-1 min-h-11 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
            >
              {isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Frown size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{isSubmitting ? t('COPY_LOGGING') : t('COPY_LOG_COMPLAINT')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
