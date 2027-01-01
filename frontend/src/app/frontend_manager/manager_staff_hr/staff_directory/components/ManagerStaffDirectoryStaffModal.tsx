// RESPONSIBILITY: Renders the Staff Directory editor with unique field associations and an accessible modal focus lifecycle.
'use client';

import { useRef, useState } from 'react';
import { Loader2, X, Save, Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import ManagerStaffDirectoryStaffModalExtendedFields from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryStaffModalExtendedFields';

import { STAFF_MODAL_FIELDS, GENDER_OPTIONS, STAFF_ROLE_OPTIONS } from '@/app/frontend_manager/manager_staff_hr/staff_directory/constants/manager_staff_payroll_and_attendance_shared.constants';
import { useManagerStaffPayrollAndAttendanceStaffForm } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryStaffForm';
import type { StaffFormValues } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_payroll_and_attendance_form.types';
import type { ManagerStaffPayrollAndAttendanceGender } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';

export default function ManagerStaffDirectoryStaffModal() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const { showModal, editId, saving, form, handleClose, submit } = useManagerStaffPayrollAndAttendanceStaffForm();
  const [showPassword, setShowPassword] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const { register, formState: { errors, isSubmitting } } = form;
  const localizedStaffRoleOptions = STAFF_ROLE_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }));
  const localizedGenderOptions = GENDER_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }));

  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: showModal, onClose: handleClose });

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto">
      <div
        ref={dialogRef}
        className="my-auto flex max-h-dialog-desktop w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-warning bg-overlay shadow-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-staff-directory-dialog-title"
        tabIndex={-1}
      >
        <div className="shrink-0 z-10 flex items-center justify-between border-b border-border bg-overlay px-8 py-5">
          <h3 id="manager-staff-directory-dialog-title" className="text-xl font-bold text-text-primary">
            {editId ? t('TEXT_HR_EDIT_STAFF_TITLE') : t('TEXT_HR_ADD_STAFF_TITLE')}
          </h3>
          <button
            data-testid="manager_hr-manager-hr-staff-modal-close-1"
            type="button"
            onClick={handleClose}
            disabled={isSubmitting || saving}
            aria-label={t('COPY_CLOSE_STAFF_FORM')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full p-2 text-text-secondary hover:bg-primary-subtle hover:text-primary-text disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate data-testid="manager_hr-managerhrstaffmodal-form-1" onSubmit={submit} className="min-h-0 flex-1 overflow-y-auto p-8 custom-scrollbar">
          {errors.root?.message && (
            <div role="alert" className="mb-6 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
              {errors.root.message}
            </div>
          )}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {STAFF_MODAL_FIELDS.map((field, mapIndex) => {
              const fieldId = `manager-staff-directory-field-${field.key}`;
              const fieldError = errors[field.key as keyof StaffFormValues];
              return (
                <div key={field.key} className={field.key === 'name' || field.key === 'address' ? 'sm:col-span-2' : ''}>
                  <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-text-primary">
                    {t(field.labelKey)}
                  </label>
                  <input
                    id={fieldId}
                    data-testid={`manager_hr-hr-managerhrstaffmodal-input-edit-staff-${mapIndex}`}
                    type={field.type}
                    placeholder={field.placeholderKey ? t(field.placeholderKey) : undefined}
                    min={field.type === 'number' ? '0' : undefined}
                    maxLength={
                      field.key === 'aadhaar' || field.type === 'tel'
                        ? 12
                        : field.key === 'email'
                          ? 254
                          : field.key === 'address'
                            ? 300
                            : 120
                    }
                    aria-invalid={fieldError ? 'true' : undefined}
                    aria-describedby={fieldError ? `${fieldId}-error` : undefined}
                    onKeyDown={field.type === 'number'
                      ? (event) => { if (['-', 'e', '+'].includes(event.key)) event.preventDefault(); }
                      : field.type === 'tel'
                        ? (event) => { if (['e', 'E', '-', '+', '.'].includes(event.key)) event.preventDefault(); }
                        : undefined}
                    className={`min-h-11 w-full rounded-xl border bg-input px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${fieldError ? 'border-danger' : 'border-border-input'}`}
                    {...register(field.key as keyof StaffFormValues, field.type === 'number' ? { valueAsNumber: true } : {})}
                  />
                  {fieldError && (
                    <p id={`${fieldId}-error`} role="alert" className="mt-1.5 text-xs text-danger-text">
                      {String(fieldError.message ?? '')}
                    </p>
                  )}
                </div>
              );
            })}

            <div>
              <label htmlFor="manager-staff-directory-role" className="mb-1.5 block text-sm font-medium text-text-secondary">{t('COPY_ROLE_2')}</label>
              <Controller
                name="role"
                control={form.control}
                render={({ field }) => (
                  <ManagerSearchableDropdown
                    id="manager-staff-directory-role"
                    ariaLabel={t('COPY_ROLE_2')}
                    ariaInvalid={Boolean(errors.role)}
                    ariaDescribedBy={errors.role ? 'manager-staff-directory-role-error' : undefined}
                    dataTestId="manager_hr-managerhrstaffmodal-managersearchabledropdown-1"
                    value={String(field.value ?? '')}
                    onChange={field.onChange}
                    options={localizedStaffRoleOptions}
                    data-testid="manager_hr-managerhrstaffmodal-searchable-dropdown-1"
                  />
                )}
              />
              {errors.role && (
                <p id="manager-staff-directory-role-error" role="alert" className="mt-1.5 text-xs text-danger-text">
                  {String(errors.role.message ?? '')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manager-staff-directory-gender" className="mb-1.5 block text-sm font-medium text-text-secondary">{t('COPY_GENDER_1')}</label>
              <Controller
                name="gender"
                control={form.control}
                render={({ field }) => (
                  <ManagerSearchableDropdown
                    id="manager-staff-directory-gender"
                    ariaLabel={t('COPY_GENDER_1')}
                    ariaInvalid={Boolean(errors.gender)}
                    ariaDescribedBy={errors.gender ? 'manager-staff-directory-gender-error' : undefined}
                    dataTestId="manager_hr-managerhrstaffmodal-managersearchabledropdown-2"
                    value={String(field.value ?? '')}
                    onChange={(value) => field.onChange(value as ManagerStaffPayrollAndAttendanceGender)}
                    options={localizedGenderOptions}
                    data-testid="manager_hr-managerhrstaffmodal-searchable-dropdown-2"
                  />
                )}
              />
              {errors.gender && (
                <p id="manager-staff-directory-gender-error" role="alert" className="mt-1.5 text-xs text-danger-text">
                  {String(errors.gender.message ?? '')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manager-staff-directory-join-date" className="mb-1.5 block text-sm font-medium text-text-secondary">
                {t('COPY_JOIN_DATE_1')}
              </label>
              <input
                id="manager-staff-directory-join-date"
                data-testid="manager_hr-manager-hr-staff-modal-input-date"
                type="date"
                aria-invalid={errors.joinDate ? 'true' : undefined}
                aria-describedby={errors.joinDate ? 'manager-staff-directory-join-date-error' : undefined}
                {...register('joinDate')}
                className={`min-h-11 w-full rounded-xl border bg-input px-4 py-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.joinDate ? 'border-danger' : 'border-border-input'}`}
              />
              {errors.joinDate && (
                <p id="manager-staff-directory-join-date-error" role="alert" className="mt-1.5 text-xs text-danger-text">
                  {String(errors.joinDate.message ?? '')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manager-staff-directory-temporary-password" className="mb-1.5 block text-sm font-medium text-text-secondary">
                {t('COPY_TEMPORARY_PASSWORD')} <span className="text-xs font-normal">{t('COPY_OPTIONAL_EDIT')}</span>
              </label>
              <div className="relative">
                <input
                  id="manager-staff-directory-temporary-password"
                  data-testid="manager_hr-manager-hr-staff-modal-input-value"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('COPY_MIN_8_CHARACTERS')}
                  maxLength={128}
                  {...register('temporaryPassword')}
                  className={`min-h-11 w-full rounded-xl border bg-input px-4 py-3 pe-11 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${errors.temporaryPassword ? 'border-danger' : 'border-border-input'}`}
                  aria-invalid={errors.temporaryPassword ? 'true' : undefined}
                  aria-describedby={errors.temporaryPassword ? 'manager-staff-directory-temporary-password-error' : undefined}
                />
                <button
                  className="min-h-11 min-w-11 inline-flex items-center justify-center absolute end-1 top-1/2 -translate-y-1/2 rounded-md text-text-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid="manager_hr-manager-hr-staff-modal-button-close"
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? t('TEXT_HR_HIDE_PASSWORD') : t('TEXT_HR_SHOW_PASSWORD')}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
                </button>
              </div>
              {errors.temporaryPassword && (
                <p id="manager-staff-directory-temporary-password-error" role="alert" className="mt-1.5 text-xs text-danger-text">
                  {String(errors.temporaryPassword.message ?? '')}
                </p>
              )}
            </div>

            <ManagerStaffDirectoryStaffModalExtendedFields register={register} errors={errors} t={t} />
          </div>

          <div className="sticky bottom-0 bg-overlay mt-8 flex justify-end gap-3 border-t border-border pt-6 shrink-0">
            <button
              data-testid="manager_hr-manager-hr-staff-modal-close-2"
              type="button"
              onClick={handleClose}
              disabled={isSubmitting || saving}
              className="min-h-11 rounded-xl border border-border px-6 py-2.5 text-sm font-semibold text-text-secondary hover:bg-primary-subtle hover:text-primary-text disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('COPY_CANCEL_1')}
            </button>
            <button
              data-testid="manager_hr-manager-hr-staff-modal-button-submit"
              type="submit"
              disabled={isSubmitting || saving}
              aria-busy={isSubmitting || saving}
              className="min-h-11 flex min-w-32 items-center justify-center gap-2 rounded-xl bg-primary px-8 py-2.5 text-sm font-bold text-on-primary hover:bg-primary-hover disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {isSubmitting || saving ? <Loader2 size={18} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin" /> : <Save size={18} strokeWidth={2} aria-hidden="true" />}
              {editId ? t('TEXT_HR_UPDATE_STAFF') : t('TEXT_HR_ADD_STAFF')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const ManagerStaffPayrollAndAttendanceStaffModal = ManagerStaffDirectoryStaffModal;

