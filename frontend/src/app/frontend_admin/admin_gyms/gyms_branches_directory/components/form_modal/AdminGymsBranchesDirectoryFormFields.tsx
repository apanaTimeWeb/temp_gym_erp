"use client";
// RESPONSIBILITY: Renders accessible 2-column responsive form fields for branch create and edit modals.
// DATA FLOW: RHF register/errors → semantic form inputs → owning AdminGymsBranchesDirectoryFormModal.

import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import {
  BRANCH_CURRENCY_OPTIONS,
  BRANCH_FORM_LIMITS,
  BRANCH_TIMEZONE_OPTIONS,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import type { BranchFormValues } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/schemas/AdminGymsBranchesDirectorySchemas';

export interface AdminGymsBranchesDirectoryFormFieldsProps {
  mode: 'create' | 'edit';
  register: UseFormRegister<BranchFormValues>;
  errors: FieldErrors<BranchFormValues>;
}

const INPUT_CLASS =
  'min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary placeholder:text-secondary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base';

const LABEL_CLASS = 'mb-1 block text-xs font-semibold text-text-primary';

const KNOWN_VALIDATION_KEYS = new Set([
  'name_min', 'name_max', 'code_len', 'code_fmt', 'gst_max', 'phone_max',
  'email_max', 'email_fmt', 'address_max', 'city_max', 'state_max',
  'time_fmt', 'time_equal', 'capacity_range', 'timezone_req', 'timezone_max', 'currency_fmt',
]);

type TextFieldConfig = {
  name: Exclude<keyof BranchFormValues, 'isPrimary' | 'timezone' | 'currency'>;
  id: string;
  labelKey: string;
  placeholderKey?: string;
  type: 'text' | 'tel' | 'email' | 'time' | 'number';
  maxLength?: number;
  required?: boolean;
  uppercase?: boolean;
  colSpan2?: boolean;
  testId: string;
};

const BRANCH_TEXT_FIELDS: readonly TextFieldConfig[] = [
  { name: 'name', id: 'branch-form-name', labelKey: 'name', placeholderKey: 'name_placeholder', type: 'text', maxLength: BRANCH_FORM_LIMITS.NAME_MAX, required: true, testId: 'admin_branches-form-name' },
  { name: 'code', id: 'branch-form-code', labelKey: 'code', placeholderKey: 'code_placeholder', type: 'text', maxLength: BRANCH_FORM_LIMITS.CODE_MAX, required: true, uppercase: true, testId: 'admin_branches-form-code' },
  { name: 'phone', id: 'branch-form-phone', labelKey: 'phone', placeholderKey: 'phone_placeholder', type: 'tel', maxLength: BRANCH_FORM_LIMITS.PHONE_MAX, testId: 'admin_branches-form-phone' },
  { name: 'email', id: 'branch-form-email', labelKey: 'email', placeholderKey: 'email_placeholder', type: 'email', maxLength: BRANCH_FORM_LIMITS.EMAIL_MAX, testId: 'admin_branches-form-email' },
  { name: 'address', id: 'branch-form-address', labelKey: 'address', placeholderKey: 'address_placeholder', type: 'text', maxLength: BRANCH_FORM_LIMITS.ADDRESS_MAX, colSpan2: true, testId: 'admin_branches-form-address' },
  { name: 'city', id: 'branch-form-city', labelKey: 'city', placeholderKey: 'city_placeholder', type: 'text', maxLength: BRANCH_FORM_LIMITS.CITY_MAX, testId: 'admin_branches-form-city' },
  { name: 'state', id: 'branch-form-state', labelKey: 'state', placeholderKey: 'state_placeholder', type: 'text', maxLength: BRANCH_FORM_LIMITS.STATE_MAX, testId: 'admin_branches-form-state' },
  { name: 'openingTime', id: 'branch-form-opening', labelKey: 'opening_time', type: 'time', testId: 'admin_branches-form-opening-time' },
  { name: 'closingTime', id: 'branch-form-closing', labelKey: 'closing_time', type: 'time', testId: 'admin_branches-form-closing-time' },
  { name: 'gstNumber', id: 'branch-form-gst', labelKey: 'gst', placeholderKey: 'gst_placeholder', type: 'text', maxLength: BRANCH_FORM_LIMITS.GST_MAX, uppercase: true, testId: 'admin_branches-form-gst' },
  { name: 'maxCapacity', id: 'branch-form-capacity', labelKey: 'max_capacity', placeholderKey: 'max_capacity_placeholder', type: 'number', testId: 'admin_branches-form-max-capacity' },
];

function renderFieldError(message: string | undefined, errorId: string, translate: (key: string) => string) {
  if (!message) return null;
  const text = KNOWN_VALIDATION_KEYS.has(message) ? translate(`branches.modal.validation.${message}`) : message;
  return <p id={errorId} role="alert" className="mt-1 text-xs text-danger-text">{text}</p>;
}

/** Accessible responsive grid of branch metadata fields with inline validation errors. */
export default function AdminGymsBranchesDirectoryFormFields({
  mode,
  register,
  errors,
}: AdminGymsBranchesDirectoryFormFieldsProps) {
  const t = useTranslations();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {BRANCH_TEXT_FIELDS.map((field) => {
        const errorMsg = errors[field.name]?.message;
        const errorId = `${field.id}-error`;
        return (
          <div key={field.name} className={field.colSpan2 ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
            <label htmlFor={field.id} className={LABEL_CLASS}>
              {t(`branches.modal.fields.${field.labelKey}`)}
              {field.required && <span className="text-danger-text"> *</span>}
            </label>
            <input
              id={field.id}
              type={field.type}
              maxLength={field.maxLength}
              min={field.type === 'number' ? 0 : undefined}
              max={field.type === 'number' ? BRANCH_FORM_LIMITS.CAPACITY_MAX : undefined}
              step={field.type === 'number' ? 1 : undefined}
              aria-invalid={Boolean(errorMsg)}
              aria-describedby={errorMsg ? errorId : undefined}
              placeholder={field.placeholderKey ? t(`branches.modal.fields.${field.placeholderKey}`) : undefined}
              className={field.uppercase ? `${INPUT_CLASS} uppercase` : INPUT_CLASS}
              data-testid={field.testId}
              {...register(field.name)}
            />
            {renderFieldError(errorMsg, errorId, t)}
          </div>
        );
      })}

      <div className="min-w-0">
        <label htmlFor="branch-form-timezone" className={LABEL_CLASS}>
          {t('branches.modal.fields.timezone')} <span className="text-danger-text">*</span>
        </label>
        <select
          id="branch-form-timezone"
          aria-invalid={Boolean(errors.timezone)}
          aria-describedby={errors.timezone ? 'branch-form-timezone-error' : undefined}
          className={INPUT_CLASS}
          data-testid="admin_branches-form-timezone"
          {...register('timezone')}
        >
          {BRANCH_TIMEZONE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        {renderFieldError(errors.timezone?.message, 'branch-form-timezone-error', t)}
      </div>

      {mode === 'create' && (
        <div className="min-w-0">
          <label htmlFor="branch-form-currency" className={LABEL_CLASS}>
            {t('branches.modal.fields.currency')} <span className="text-danger-text">*</span>
          </label>
          <select
            id="branch-form-currency"
            aria-invalid={Boolean(errors.currency)}
            aria-describedby={errors.currency ? 'branch-form-currency-error' : undefined}
            className={INPUT_CLASS}
            data-testid="admin_branches-form-currency"
            {...register('currency')}
          >
            {BRANCH_CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {renderFieldError(errors.currency?.message, 'branch-form-currency-error', t)}
        </div>
      )}

      <div className="flex min-h-11 items-center gap-2 sm:col-span-2">
        <input
          id="branch-form-is-primary"
          type="checkbox"
          className="h-5 w-5 rounded border border-border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="admin_branches-form-is-primary"
          {...register('isPrimary')}
        />
        <label htmlFor="branch-form-is-primary" className="text-sm font-medium text-text-primary">
          {t('branches.modal.fields.is_primary')}
        </label>
      </div>
    </div>
  );
}
