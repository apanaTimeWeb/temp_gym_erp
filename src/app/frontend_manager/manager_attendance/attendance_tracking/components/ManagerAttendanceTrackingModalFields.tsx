// RESPONSIBILITY: Renders the Mark Attendance modal date/time/status fields with accessible validation alerts.
'use client';
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import type { AttendanceFormValues } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_form.types';
import type { ManagerAttendanceTrackingPersonType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

const SESSION_TYPE_LABELS: Record<'General' | 'PT' | 'Class', string> = {
  General: 'COPY_SESSION_GENERAL',
  PT: 'COPY_SESSION_PT',
  Class: 'COPY_SESSION_CLASS',
};

function resolveValidationMessage(message: string | undefined, t: (key: string) => string): string {
  if (!message) return '';
  return message.startsWith('VALIDATION_') ? t(message) : message;
}

interface ManagerAttendanceTrackingModalFieldsProps {
  watchType: ManagerAttendanceTrackingPersonType;
  watchStatus: string;
  todayDate: string;
  register: UseFormRegister<AttendanceFormValues>;
  errors: FieldErrors<AttendanceFormValues>;
}

export function ManagerAttendanceTrackingModalFields({
  watchType,
  watchStatus,
  todayDate,
  register,
  errors,
}: ManagerAttendanceTrackingModalFieldsProps) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const isLeave = watchStatus === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE;
  const isPresent = watchStatus === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT;

  return (
    <>
      {watchType === 'MEMBER' && (
        <div>
          <span className="block text-sm font-medium text-text-secondary mb-2">{t('COPY_SESSION_TYPE')}</span>
          <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={t('COPY_SESSION_TYPE')}>
            {(['General', 'PT', 'Class'] as const).map((sType) => (
              <label key={sType} className="min-h-11 flex items-center gap-2 text-sm text-text-primary cursor-pointer">
                <input
                  data-testid={`manager_attendance-attendance-modal-input-radio-session-${sType.toLowerCase()}`}
                  type="radio"
                  value={sType}
                  {...register('sessionType')}
                  className="text-text-primary focus-visible:ring-focus-ring"
                />
                <span>{t(SESSION_TYPE_LABELS[sType])}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {watchType === 'STAFF' && (
        <div>
          <span id="managerattendancemodal-status-label" className="block text-sm font-medium text-text-secondary mb-2">
            {t('COPY_STATUS_2')}
          </span>
          <div
            role="radiogroup"
            aria-labelledby="managerattendancemodal-status-label"
            aria-invalid={errors.status ? 'true' : undefined}
            aria-describedby={errors.status ? 'managerattendancemodal-status-error' : undefined}
            className="flex flex-wrap gap-4"
          >
            <label className="min-h-11 flex items-center gap-2 text-sm text-text-primary cursor-pointer">
              <input
                data-testid="manager_attendance-attendance-modal-input-radio-select-3"
                type="radio"
                value={MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT}
                {...register('status')}
                className="text-text-primary focus-visible:ring-focus-ring"
              />
              {t('COPY_PRESENT_3')}
            </label>
            <label className="min-h-11 flex items-center gap-2 text-sm text-text-primary cursor-pointer">
              <input
                data-testid="manager_attendance-attendance-modal-input-radio-select-4"
                type="radio"
                value={MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE}
                {...register('status')}
                className="text-text-primary focus-visible:ring-focus-ring"
              />
              {t('COPY_LEAVE_1')}
            </label>
          </div>
          {errors.status && (
            <p id="managerattendancemodal-status-error" role="alert" className="text-danger-text text-xs mt-1">
              {resolveValidationMessage(errors.status.message, t)}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="manager-managerattendancemodal-field-1" className="block text-sm font-medium text-text-secondary mb-1">
            {isLeave ? t('COPY_START_DATE') : t('COPY_DATE')}
          </label>
          <input
            id="manager-managerattendancemodal-field-1"
            data-testid="manager_attendance-attendance-modal-input-date-1"
            type="date"
            min={!isLeave ? todayDate : undefined}
            max={!isLeave ? todayDate : undefined}
            readOnly={!isLeave}
            {...register('date')}
            className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
              errors.date ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
            } bg-input text-text-primary ${!isLeave ? 'border-dashed cursor-default' : ''}`}
            aria-invalid={errors.date ? 'true' : undefined}
            aria-describedby={errors.date ? 'managerattendancemodal-date-error' : undefined}
          />
          {errors.date && (
            <p id="managerattendancemodal-date-error" role="alert" className="text-danger-text text-xs mt-1">
              {resolveValidationMessage(errors.date.message, t)}
            </p>
          )}
        </div>

        {isLeave && (
          <div>
            <label htmlFor="manager-managerattendancemodal-field-2" className="block text-sm font-medium text-text-secondary mb-1">
              {t('COPY_END_DATE_OPTIONAL')}
            </label>
            <input
              id="manager-managerattendancemodal-field-2"
              data-testid="manager_attendance-attendance-modal-input-date-2"
              type="date"
              {...register('endDate')}
              className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
                errors.endDate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
              } bg-input text-text-primary`}
              aria-invalid={errors.endDate ? 'true' : undefined}
              aria-describedby={errors.endDate ? 'managerattendancemodal-endDate-error' : undefined}
            />
            {errors.endDate && (
              <p id="managerattendancemodal-endDate-error" role="alert" className="text-danger-text text-xs mt-1">
                {resolveValidationMessage(errors.endDate.message, t)}
              </p>
            )}
          </div>
        )}

        {isPresent && (
          <div>
            <label htmlFor="manager-managerattendancemodal-field-3" className="block text-sm font-medium text-text-secondary mb-1">
              {t('COPY_CHECK_TIME')}
            </label>
            <input
              id="manager-managerattendancemodal-field-3"
              data-testid="manager_attendance-attendance-modal-input-time"
              type="time"
              {...register('checkIn')}
              className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
                errors.checkIn ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
              } bg-input text-text-primary`}
              aria-invalid={errors.checkIn ? 'true' : undefined}
              aria-describedby={errors.checkIn ? 'managerattendancemodal-checkIn-error' : undefined}
            />
            {errors.checkIn && (
              <p id="managerattendancemodal-checkIn-error" role="alert" className="text-danger-text text-xs mt-1">
                {resolveValidationMessage(errors.checkIn.message, t)}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
