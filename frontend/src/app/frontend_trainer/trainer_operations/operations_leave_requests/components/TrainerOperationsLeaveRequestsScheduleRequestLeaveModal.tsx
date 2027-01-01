"use client";
// RESPONSIBILITY: Modal drawer for trainers to submit a new leave request with unsaved-changes and idempotency protection.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import type { FieldErrors } from 'react-hook-form';

import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureUnsavedChangesGuard';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/TrainerOperationsLeaveRequestsuseTrainerInfrastructureDialogFocusTrap';
import { TRAINER_SCHEDULE_LEAVE_TYPE_OPTIONS } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleConstants';
import { useTrainerScheduleMutations } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/hooks/useTrainerOperationsLeaveRequestsScheduleMutations';
import { TrainerScheduleCreateLeaveDtoSchema } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/schemas/TrainerOperationsLeaveRequestsScheduleDomainSchemas';
import { useTrainerScheduleStore } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/state/useTrainerOperationsLeaveRequestsScheduleStore';
import type { TrainerScheduleCreateLeaveDto } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleTypes';

export default function TrainerScheduleRequestLeaveModal() {
  const t = useTranslations('TRAINER_SCHEDULE');
  const dialogRef = useRef<HTMLDivElement>(null);
  const { showLeaveModal, closeLeaveModal } = useTrainerScheduleStore();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const { requestLeave, requestLeavePending } = useTrainerScheduleMutations();

  const {
    register,
    handleSubmit: submitForm,
    reset,
    control,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<TrainerScheduleCreateLeaveDto>({
    resolver: zodResolver(TrainerScheduleCreateLeaveDtoSchema),
    defaultValues: { leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '', attachmentUrl: '' },
    mode: 'onTouched',
  });

  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(isDirty && !requestLeavePending);
  const { begin, clear, syncPayload } = useTrainerInfrastructureIdempotencyKey();
  const watchedPayload = useWatch({ control });
  const payloadFingerprint = JSON.stringify(watchedPayload);

  useEffect(() => {
    syncPayload('request-leave', payloadFingerprint);
  }, [syncPayload, payloadFingerprint]);

  const handleClose = async () => {
    const approved = await guardNavigation(closeLeaveModal);
    if (approved) clear('request-leave');
  };

  useTrainerInfrastructureDialogFocusTrap({ isOpen: showLeaveModal, dialogRef, onEscape: () => void handleClose() });

  useEffect(() => {
    if (showLeaveModal) {
      reset({ leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '', attachmentUrl: '' });
    }
  }, [showLeaveModal, reset]);

  if (!showLeaveModal || typeof document === 'undefined') return null;

  const handleSubmit = async (data: TrainerScheduleCreateLeaveDto) => {
    try {
      const response = await requestLeave({ data, idempotencyKey: begin('request-leave') });
      showSuccess(response.message, 'trainer-schedule-leave-success');
      clear('request-leave');
      reset({ leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '', attachmentUrl: '' });
      closeLeaveModal();
    } catch (error) {
      showError(error, 'trainer-schedule-leave-error');
    }
  };

  const handleInvalid = (fieldErrors: FieldErrors<TrainerScheduleCreateLeaveDto>) => {
    const fieldOrder: (keyof TrainerScheduleCreateLeaveDto)[] = ['leaveType', 'startDate', 'endDate', 'reason', 'attachmentUrl'];
    const fieldIdMap: Record<keyof TrainerScheduleCreateLeaveDto, string> = {
      leaveType: 'trainer-leave-type',
      startDate: 'trainer-leave-start-date',
      endDate: 'trainer-leave-end-date',
      reason: 'trainer-leave-reason',
      attachmentUrl: 'trainer-leave-attachment-url',
    };
    const firstInvalid = fieldOrder.find((field) => Boolean(fieldErrors[field]));
    if (!firstInvalid) return;
    setFocus(firstInvalid);
    const target = document.getElementById(fieldIdMap[firstInvalid]);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return createPortal(
    <>
      <div className="fixed inset-0 bg-overlay-backdrop backdrop-blur-sm z-50 motion-safe:transition-opacity" onClick={() => void handleClose()} data-testid="trainer_schedule-trainerschedulerequestleavemodal-div_1" />
      <div ref={dialogRef} className="fixed end-0 top-0 h-full w-full max-w-lg bg-overlay border-s border-border shadow-dialog z-50 flex flex-col motion-safe:transition-transform motion-safe:duration-slow" role="dialog" aria-modal="true" aria-labelledby="trainer-request-leave-title">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border bg-overlay shrink-0">
          <div>
            <h2 id="trainer-request-leave-title" className="text-section-title font-black text-text-primary">{t('TEXT_REQUEST_LEAVE')}</h2>
            <p className="text-xs text-text-secondary mt-1">{t('TEXT_SUBMIT_TIME_OFF_FOR_MANAGER_APPROVAL')}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleClose()}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 bg-input hover:bg-surface-hover text-text-secondary rounded-full motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_CANCEL')}
            data-testid="trainer_schedule-trainerschedulerequestleavemodal-button_2"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate id="leave-form" onSubmit={submitForm(handleSubmit, handleInvalid)} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scrollbar" data-testid="trainer_schedule-trainerschedulerequestleavemodal-form_3">
          <div>
            <label htmlFor="trainer-leave-type" className="block text-sm font-bold text-text-primary mb-1.5">{t('TEXT_LEAVE_TYPE')}</label>
            <select
              id="trainer-leave-type"
              aria-invalid={Boolean(errors.leaveType)}
              aria-describedby={errors.leaveType ? 'trainer-leave-type-error' : undefined}
              {...register('leaveType')}
              className={`w-full min-h-11 bg-input border rounded-xl px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 cursor-pointer ${errors.leaveType ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
              data-testid="trainer_schedule-trainerschedulerequestleavemodal-select_4"
            >
              {TRAINER_SCHEDULE_LEAVE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} data-testid={`trainer_schedule-request-leave_modal_leave_type_option${opt.value}`}>
                  {t(opt.labelKey)}
                </option>
              ))}
            </select>
            {errors.leaveType && <p id="trainer-leave-type-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_schedule-request-leave-modal-error-state-101">{t(errors.leaveType?.message || '')}</p>}
          </div>

          <div>
            <label htmlFor="trainer-leave-start-date" className="block text-sm font-bold text-text-primary mb-1.5">{t('TEXT_START_DATE')}</label>
            <input
              id="trainer-leave-start-date"
              type="date"
              aria-invalid={Boolean(errors.startDate)}
              aria-describedby={errors.startDate ? 'trainer-leave-start-date-error' : undefined}
              {...register('startDate')}
              className={`w-full min-h-11 bg-input border rounded-xl px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 motion-safe:transition-all ${errors.startDate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
              data-testid="trainer_schedule-trainerschedulerequestleavemodal-input_5"
            />
            {errors.startDate && <p id="trainer-leave-start-date-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_schedule-request-leave-modal-error-state-114">{t(errors.startDate?.message || '')}</p>}
          </div>

          <div>
            <label htmlFor="trainer-leave-end-date" className="block text-sm font-bold text-text-primary mb-1.5">{t('TEXT_END_DATE')}</label>
            <input
              id="trainer-leave-end-date"
              type="date"
              aria-invalid={Boolean(errors.endDate)}
              aria-describedby={errors.endDate ? 'trainer-leave-end-date-error' : undefined}
              {...register('endDate')}
              className={`w-full min-h-11 bg-input border rounded-xl px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 motion-safe:transition-all ${errors.endDate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
              data-testid="trainer_schedule-trainerschedulerequestleavemodal-input_6"
            />
            {errors.endDate && <p id="trainer-leave-end-date-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_schedule-request-leave-modal-error-state-127">{t(errors.endDate?.message || '')}</p>}
          </div>

          <div>
            <label htmlFor="trainer-leave-reason" className="block text-sm font-bold text-text-primary mb-1.5">{t('TEXT_REASON_FOR_LEAVE')}</label>
            <textarea
              id="trainer-leave-reason"
              maxLength={300}
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? 'trainer-leave-reason-error' : undefined}
              rows={4}
              {...register('reason')}
              placeholder={t('TEXT_E_G_MEDICAL_REASONS_FAMILY_FUNCTION')}
              className={`w-full bg-input border rounded-xl px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 motion-safe:transition-all resize-none ${errors.reason ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
              data-testid="trainer_schedule-trainerschedulerequestleavemodal-textarea_7"
            />
            {errors.reason && <p id="trainer-leave-reason-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_schedule-request-leave-modal-error-state-141">{t(errors.reason?.message || '')}</p>}
          </div>

          <div>
            <label htmlFor="trainer-leave-attachment-url" className="block text-sm font-bold text-text-primary mb-1.5">{t('TEXT_LR_DOCUMENT_URL_OPTIONAL')}</label>
            <input
              id="trainer-leave-attachment-url"
              type="url"
              maxLength={2048}
              placeholder={t('TEXT_LR_DOCUMENT_URL_PLACEHOLDER')}
              aria-invalid={Boolean(errors.attachmentUrl)}
              aria-describedby={errors.attachmentUrl ? 'trainer-leave-attachment-url-error' : undefined}
              {...register('attachmentUrl')}
              className={`w-full min-h-11 bg-input border rounded-xl px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 motion-safe:transition-all ${errors.attachmentUrl ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
              data-testid="trainer_schedule-trainerschedulerequestleavemodal-input_attachment"
            />
            {errors.attachmentUrl && <p id="trainer-leave-attachment-url-error" role="alert" className="text-danger-text text-xs mt-1">{t(errors.attachmentUrl?.message || '')}</p>}
          </div>
        </form>

        <div className="p-4 sm:p-6 border-t border-border bg-overlay flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void handleClose()}
            className="min-h-11 px-5 py-2.5 text-sm font-bold text-text-secondary bg-input hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_schedule-trainerschedulerequestleavemodal-button_8"
          >
            {t('TEXT_CANCEL')}
          </button>
          <button
            type="submit"
            form="leave-form"
            disabled={requestLeavePending}
            className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold text-on-primary bg-primary hover:bg-primary-hover rounded-xl motion-safe:transition-opacity disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            data-testid="trainer_schedule-schedule-request_leave_modal_submit"
          >
            {requestLeavePending ? <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" /> : null}
            {t('TEXT_SUBMIT_REQUEST')}
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
