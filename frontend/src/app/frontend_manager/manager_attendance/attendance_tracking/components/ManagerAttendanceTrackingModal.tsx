// RESPONSIBILITY: Renders the Mark Attendance modal shell with RHF v7, PII masking, local focus trap, and unsaved-changes guard.
'use client';
import { useRef } from 'react';
import { X, CheckCircle, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import { ManagerAttendanceTrackingModalFields } from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingModalFields';
import { useManagerAttendanceTrackingLocalDialogFocusTrap } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLocalDialogFocusTrap';
import { useManagerAttendanceTrackingForm } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingForm';
import { ManagerAttendanceTrackingMaskSensitiveData } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';

function resolveValidationMessage(message: string | undefined, t: (key: string) => string): string {
  if (!message) return '';
  return message.startsWith('VALIDATION_') ? t(message) : message;
}

export default function ManagerAttendanceTrackingModal() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const { showModal, members, staff, lookupError, tab, form, handleClose, submit, watchType, watchStatus, todayDate } = useManagerAttendanceTrackingForm();
  const { register, control, formState: { errors, isSubmitting } } = form;
  const dialogRef = useRef<HTMLDivElement>(null);

  useManagerAttendanceTrackingLocalDialogFocusTrap({ dialogRef, isOpen: showModal, onClose: handleClose });

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto">
      <div
        ref={dialogRef}
        className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden border border-border"
        role="dialog"
        aria-modal="true"
        aria-labelledby="managerattendancemodal-dialog-title"
      >
        <div className="flex justify-between items-center p-5 border-b border-border shrink-0 bg-overlay">
          <h3 className="font-bold text-lg text-text-primary" id="managerattendancemodal-dialog-title">
            {t('COPY_RECORD_ATTENDANCE')}
          </h3>
          <button
            data-testid="manager_attendance-attendance-modal-close-1"
            type="button"
            aria-label={t('COPY_CLOSE_ATTENDANCE_FORM')}
            onClick={handleClose}
            className="min-h-11 min-w-11 flex items-center justify-center text-text-secondary hover:text-primary-text hover:bg-primary-subtle p-1 rounded-md motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form
          data-testid="manager_attendance-managerattendancemodal-form-1"
          onSubmit={submit}
          noValidate
          className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0"
        >
          {lookupError && (
            <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              {t('COPY_LOOKUP_UNAVAILABLE')}
            </div>
          )}
          {errors.root?.message && (
            <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              {errors.root.message}
            </div>
          )}

          {tab === 'Daily Attendance Report' && (
            <div>
              <span className="block text-sm font-medium text-text-secondary mb-2">{t('COPY_USER_TYPE')}</span>
              <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={t('COPY_USER_TYPE')}>
                <label className="min-h-11 flex items-center gap-2 cursor-pointer">
                  <input data-testid="manager_attendance-attendance-modal-input-radio-select-1" type="radio" value="MEMBER" {...register('type')} className="text-text-primary focus-visible:ring-focus-ring h-4 w-4" />
                  <span className="text-sm font-medium text-text-primary">{t('COPY_MEMBER')}</span>
                </label>
                <label className="min-h-11 flex items-center gap-2 cursor-pointer">
                  <input data-testid="manager_attendance-attendance-modal-input-radio-select-2" type="radio" value="STAFF" {...register('type')} className="text-text-primary focus-visible:ring-focus-ring h-4 w-4" />
                  <span className="text-sm font-medium text-text-primary">{t('COPY_STAFF')}</span>
                </label>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              {watchType === 'MEMBER' ? t('COPY_SELECT_MEMBER') : t('COPY_SELECT_STAFF')}
            </label>
            {watchType === 'MEMBER' ? (
              <Controller
                name="memberId"
                control={control}
                render={({ field }) => (
                  <ManagerSearchableDropdown
                    ariaLabel={t('COPY_SELECT_MEMBER')}
                    ariaInvalid={Boolean(errors.memberId)}
                    ariaDescribedBy={errors.memberId ? 'managerattendancemodal-memberId-error' : undefined}
                    dataTestId="manager_attendance-managerattendancemodal-managersearchabledropdown-1"
                    options={members.map((m) => ({
                      label: `${m.name} (${ManagerAttendanceTrackingMaskSensitiveData(m.phone, 'phone')})`,
                      value: String(m.id),
                    }))}
                    value={field.value || ''}
                    onChange={field.onChange}
                    placeholder={t('COPY_SEARCH_MEMBER')}
                  />
                )}
              />
            ) : (
              <Controller
                name="staffId"
                control={control}
                render={({ field }) => (
                  <ManagerSearchableDropdown
                    ariaLabel={t('COPY_SELECT_STAFF')}
                    ariaInvalid={Boolean(errors.staffId)}
                    ariaDescribedBy={errors.staffId ? 'managerattendancemodal-staffId-error' : undefined}
                    dataTestId="manager_attendance-managerattendancemodal-managersearchabledropdown-2"
                    options={staff.map((s) => ({
                      label: `${s.name} - ${s.role || t('COPY_STAFF')}`,
                      value: String(s.id),
                    }))}
                    value={field.value || ''}
                    onChange={field.onChange}
                    placeholder={t('COPY_SEARCH_STAFF')}
                  />
                )}
              />
            )}
            {errors.memberId && watchType === 'MEMBER' && (
              <p id="managerattendancemodal-memberId-error" role="alert" className="text-danger-text text-xs mt-1">
                {resolveValidationMessage(errors.memberId.message, t)}
              </p>
            )}
            {errors.staffId && watchType === 'STAFF' && (
              <p id="managerattendancemodal-staffId-error" role="alert" className="text-danger-text text-xs mt-1">
                {resolveValidationMessage(errors.staffId.message, t)}
              </p>
            )}
          </div>

          <ManagerAttendanceTrackingModalFields
            watchType={watchType}
            watchStatus={watchStatus}
            todayDate={todayDate}
            register={register}
            errors={errors}
          />

          <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 flex justify-end gap-3 z-10 shrink-0">
            <button
              data-testid="manager_attendance-attendance-modal-close-2"
              type="button"
              onClick={handleClose}
              className="min-h-11 min-w-11 px-4 py-2 border border-border rounded-lg font-medium text-text-secondary hover:text-primary-text hover:bg-primary-subtle motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {t('COPY_CANCEL')}
            </button>
            <button
              data-testid="manager_attendance-attendance-modal-button-submit"
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 min-w-32 px-4 py-2 rounded-lg font-medium text-on-primary bg-primary flex items-center justify-center gap-2 motion-safe:transition-colors hover:bg-primary-hover disabled:opacity-70 motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {isSubmitting ? (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              ) : (
                <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{t('COPY_CHECK')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
