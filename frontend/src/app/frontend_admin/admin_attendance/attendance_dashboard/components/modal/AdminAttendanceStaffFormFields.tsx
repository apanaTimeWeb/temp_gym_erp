"use client";
// RESPONSIBILITY: Renders form fields and inline Zod validation errors for Staff & Manager manual attendance.
// DATA FLOW: RHF control/register/errors & API roster options → AdminAttendanceStaffFormFields → accessible inputs.

import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import {
  ADMIN_NOTES_MAX_LENGTH,
  STAFF_NAME_MAX_LENGTH,
  STAFF_ROLE_LABEL_KEYS,
  STAFF_ROLE_OPTIONS,
  STAFF_SHIFT_OPTIONS,
  STAFF_STATUS_OPTIONS,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import type { StaffAttendanceFormValues } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas';
import type {
  StaffAttendanceStatus,
  StaffReferenceOption,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

interface StaffAttendanceFormFieldsProps {
  isEditing: boolean;
  selectedStaffId: string;
  activeStatus: StaffAttendanceStatus;
  staffOptions: StaffReferenceOption[];
  staffOptionsPending: boolean;
  staffOptionsError?: boolean;
  onRetryStaffOptions?: () => void;
  branchChoices: string[];
  branchError?: boolean;
  onRetryBranches?: () => void;
  errors: FieldErrors<StaffAttendanceFormValues>;
  register: UseFormRegister<StaffAttendanceFormValues>;
  setValue: UseFormSetValue<StaffAttendanceFormValues>;
  onSelectStaffPreset: (staffId: string) => void;
}

const STATUS_ACTIVE_STYLES: Record<StaffAttendanceStatus, string> = {
  PRESENT: 'bg-success-bg border-success text-success-text',
  LATE: 'bg-warning-bg border-warning text-warning-text',
  HALF_DAY: 'bg-info-bg border-border text-info-text',
  ON_LEAVE: 'bg-surface-highlight border-primary text-primary-text',
};

/**
 * @description Presentational field group for StaffAttendanceFormDialog using RHF v7 register/setValue and semantic tokens.
 */
export default function AdminAttendanceStaffFormFields({
  isEditing,
  selectedStaffId,
  activeStatus,
  staffOptions,
  staffOptionsPending,
  staffOptionsError,
  onRetryStaffOptions,
  branchChoices,
  branchError,
  onRetryBranches,
  errors,
  register,
  setValue,
  onSelectStaffPreset,
}: StaffAttendanceFormFieldsProps) {
  const t = useTranslations();

  const resolveErrorText = (code?: string) => {
    if (!code) return null;
    return code.startsWith('VALIDATION_') ? t(`attendance.staff.validation.${code}`) : code;
  };

  return (
    <>
      {!isEditing && (staffOptions.length > 0 || staffOptionsError) ? (
        <div>
          <label htmlFor="staff-preset-select" className="block text-xs font-bold text-text-primary mb-1">
            {t('attendance.staff.modal.staffRosterLabel')}
          </label>
          {staffOptionsError ? (
            <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              <span>{t('attendance.staff.errors.loadFailed')}</span>
              {onRetryStaffOptions ? (
                <button type="button" onClick={onRetryStaffOptions} className="min-h-11 underline font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded">
                  {t('AdminAttendanceError.retry')}
                </button>
              ) : null}
            </div>
          ) : (
            <select
              id="staff-preset-select"
              value={selectedStaffId}
              onChange={(e) => onSelectStaffPreset(e.target.value)}
              disabled={staffOptionsPending}
              className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="">{t('attendance.staff.modal.selectStaffPlaceholder')}</option>
              {staffOptions.map((staff) => (
                <option key={staff.id} value={staff.id}>
                  {staff.name} — {t(STAFF_ROLE_LABEL_KEYS[staff.role])} ({staff.branchName})
                </option>
              ))}
            </select>
          )}
        </div>
      ) : null}

      <div>
        <label htmlFor="staff-attendance-field-name" className="block text-xs font-bold text-text-primary mb-1">
          {t('attendance.staff.modal.staffNameLabel')}
        </label>
        <input
          id="staff-attendance-field-name"
          type="text"
          maxLength={STAFF_NAME_MAX_LENGTH}
          aria-invalid={errors.name ? 'true' : 'false'}
          aria-describedby={errors.name ? 'staff-attendance-err-name' : undefined}
          placeholder={t('attendance.staff.modal.staffNamePlaceholder')}
          {...register('name')}
          className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
        />
        {errors.name ? (
          <p id="staff-attendance-err-name" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.name.message)}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="staff-attendance-field-role" className="block text-xs font-bold text-text-primary mb-1">
            {t('attendance.staff.modal.roleLabel')}
          </label>
          <select
            id="staff-attendance-field-role"
            aria-invalid={errors.role ? 'true' : 'false'}
            aria-describedby={errors.role ? 'staff-attendance-err-role' : undefined}
            {...register('role')}
            className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
          >
            {STAFF_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
          {errors.role ? (
            <p id="staff-attendance-err-role" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.role.message)}</p>
          ) : null}
        </div>
        <div>
          <label htmlFor="staff-attendance-field-branchName" className="block text-xs font-bold text-text-primary mb-1">
            {t('attendance.staff.modal.branchLabel')}
          </label>
          <select
            id="staff-attendance-field-branchName"
            aria-invalid={errors.branchName ? 'true' : 'false'}
            aria-describedby={errors.branchName ? 'staff-attendance-err-branch' : undefined}
            {...register('branchName')}
            className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
          >
            <option value="">{t('attendance.staff.modal.selectBranchPlaceholder')}</option>
            {branchChoices.map((branchName) => (
              <option key={branchName} value={branchName}>{branchName}</option>
            ))}
          </select>
          {branchError ? (
            <div role="alert" className="mt-1 flex items-center gap-2 text-xs text-danger-text">
              <span>{t('AdminAttendanceError.branchesFailed')}</span>
              {onRetryBranches ? (
                <button type="button" onClick={onRetryBranches} className="underline font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded">
                  {t('AdminAttendanceError.retry')}
                </button>
              ) : null}
            </div>
          ) : null}
          {errors.branchName ? (
            <p id="staff-attendance-err-branch" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.branchName.message)}</p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="staff-attendance-field-date" className="block text-xs font-bold text-text-primary mb-1">
            {t('attendance.staff.modal.dateLabel')}
          </label>
          <input
            id="staff-attendance-field-date"
            type="date"
            aria-invalid={errors.date ? 'true' : 'false'}
            aria-describedby={errors.date ? 'staff-attendance-err-date' : undefined}
            {...register('date')}
            className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
          />
          {errors.date ? (
            <p id="staff-attendance-err-date" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.date.message)}</p>
          ) : null}
        </div>
        <div>
          <label htmlFor="staff-attendance-field-shift" className="block text-xs font-bold text-text-primary mb-1">
            {t('attendance.staff.modal.shiftLabel')}
          </label>
          <select
            id="staff-attendance-field-shift"
            aria-invalid={errors.shift ? 'true' : 'false'}
            aria-describedby={errors.shift ? 'staff-attendance-err-shift' : undefined}
            {...register('shift')}
            className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
          >
            {STAFF_SHIFT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
          {errors.shift ? (
            <p id="staff-attendance-err-shift" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.shift.message)}</p>
          ) : null}
        </div>
      </div>

      <div>
        <span className="block text-xs font-bold text-text-primary mb-1">{t('attendance.staff.modal.statusLabel')}</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {STAFF_STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={activeStatus === option.value}
              onClick={() => setValue('status', option.value, { shouldDirty: true, shouldValidate: true })}
              className={`min-h-11 py-2 px-3 rounded-xl text-xs font-bold border motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                activeStatus === option.value ? STATUS_ACTIVE_STYLES[option.value] : 'bg-card border-border text-secondary hover:text-text-primary'
              }`}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {activeStatus !== 'ON_LEAVE' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="staff-attendance-field-checkInTime" className="block text-xs font-bold text-text-primary mb-1">
              {t('attendance.staff.modal.checkInLabel')}
            </label>
            <input
              id="staff-attendance-field-checkInTime"
              type="text"
              maxLength={20}
              aria-invalid={errors.checkInTime ? 'true' : 'false'}
              aria-describedby={errors.checkInTime ? 'staff-attendance-err-checkin' : undefined}
              placeholder={t('attendance.staff.modal.checkInPlaceholder')}
              {...register('checkInTime')}
              className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
            />
            {errors.checkInTime ? (
              <p id="staff-attendance-err-checkin" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.checkInTime.message)}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="staff-attendance-field-checkOutTime" className="block text-xs font-bold text-text-primary mb-1">
              {t('attendance.staff.modal.checkOutLabel')}
            </label>
            <input
              id="staff-attendance-field-checkOutTime"
              type="text"
              maxLength={20}
              aria-invalid={errors.checkOutTime ? 'true' : 'false'}
              aria-describedby={errors.checkOutTime ? 'staff-attendance-err-checkout' : undefined}
              placeholder={t('attendance.staff.modal.checkOutPlaceholder')}
              {...register('checkOutTime')}
              className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
            />
            {errors.checkOutTime ? (
              <p id="staff-attendance-err-checkout" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.checkOutTime.message)}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div>
        <label htmlFor="staff-attendance-field-adminNotes" className="block text-xs font-bold text-text-primary mb-1">
          {t('attendance.staff.modal.notesLabel')}
        </label>
        <input
          id="staff-attendance-field-adminNotes"
          type="text"
          maxLength={ADMIN_NOTES_MAX_LENGTH}
          aria-invalid={errors.adminNotes ? 'true' : 'false'}
          aria-describedby={errors.adminNotes ? 'staff-attendance-err-notes' : undefined}
          placeholder={t('attendance.staff.modal.notesPlaceholder')}
          {...register('adminNotes')}
          className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-[invalid=true]:border-danger"
        />
        {errors.adminNotes ? (
          <p id="staff-attendance-err-notes" className="mt-1 text-xs text-danger-text">{resolveErrorText(errors.adminNotes.message)}</p>
        ) : null}
      </div>
    </>
  );
}
