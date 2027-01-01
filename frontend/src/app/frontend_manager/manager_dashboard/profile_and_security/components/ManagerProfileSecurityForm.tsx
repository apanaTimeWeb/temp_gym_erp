// RESPONSIBILITY: Renders the password change form tab within ManagerProfileAndSecurityMain; transport and form lifecycle live in owning hooks.
'use client';
import { useState, type FormEventHandler } from 'react';

import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';

import { PROFILE_PASSWORD_MAX } from '@/app/frontend_manager/manager_dashboard/profile_and_security/schemas/manager_profile_and_security_form_forms.schemas';
import type { ManagerPasswordFormValues } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security_form.types';

const PASSWORD_VALIDATION_KEYS = new Set([
  'VAL_CURRENT_PASSWORD_REQ',
  'VAL_NEW_PASSWORD_MIN',
  'VAL_CONFIRM_PASSWORD_REQ',
  'VAL_PASSWORD_MAX',
  'VAL_PASSWORDS_MISMATCH',
]);

const INPUT_CLASS =
  'w-full min-h-11 px-4 pe-12 py-2.5 bg-input border border-border rounded-lg text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page';

const SUBMIT_BUTTON_CLASS =
  'min-h-11 min-w-32 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-on-primary font-semibold rounded-lg text-sm disabled:opacity-60 disabled:cursor-not-allowed hover:bg-primary-hover motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page';

export interface ManagerProfileSecurityFormProps {
  passwordForm: UseFormReturn<ManagerPasswordFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

/** @description Security password-update form panel for Manager profile security. @dependencies react-hook-form, next-intl, module types. @edge-case Preserves accessible show/hide password toggles and field-level validation alerts. */
export function ManagerProfileSecurityForm({ passwordForm, onSubmit }: ManagerProfileSecurityFormProps) {
  const t = useTranslations('MANAGER_PROFILE_AND_SECURITY');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { errors, isSubmitting } = passwordForm.formState;

  const passwordFields: Array<{
    field: keyof ManagerPasswordFormValues;
    label: string;
    show: boolean;
    setShow: (value: boolean) => void;
  }> = [
    { field: 'currentPassword', label: t('COPY_CURRENT_PASSWORD'), show: showCurrent, setShow: setShowCurrent },
    { field: 'newPassword', label: t('COPY_NEW_PASSWORD'), show: showNew, setShow: setShowNew },
    { field: 'confirmPassword', label: t('COPY_CONFIRM_NEW_PASSWORD'), show: showConfirm, setShow: setShowConfirm },
  ];

  return (
    <form
      role="tabpanel"
      id="manager-profile-tabpanel"
      aria-labelledby="manager-profile-tab-security"
      tabIndex={0}
      noValidate
      data-testid="manager_profile-managerprofilemain-form-2"
      onSubmit={onSubmit}
      className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-card space-y-5"
    >
      <h2 className="text-base font-semibold text-text-primary">{t('COPY_CHANGE_PASSWORD')}</h2>
      {errors.root?.message && (
        <div role="alert" data-testid="manager_profile-security-root-error" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
          {errors.root.message}
        </div>
      )}
      {passwordFields.map(({ field, label, show, setShow }, mapIndex) => {
        const error = errors[field];
        return (
          <div key={field} className="space-y-1">
            <label htmlFor={`manager-profile-${field}`} className="block text-sm font-medium text-text-secondary">
              {label} *
            </label>
            <div className="relative">
              <input
                data-testid={`manager_profile-profile-managerprofilemain-input-change-password-${mapIndex}`}
                id={`manager-profile-${field}`}
                type={show ? 'text' : 'password'}
                maxLength={PROFILE_PASSWORD_MAX}
                autoComplete={field === 'currentPassword' ? 'current-password' : 'new-password'}
                {...passwordForm.register(field)}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? `manager-profile-${field}-error` : undefined}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                data-testid={`manager_profile-profile-managerprofilemain-button-change-password-${mapIndex}`}
                onClick={() => setShow(!show)}
                aria-label={show ? t('COPY_HIDE_PASSWORD') : t('COPY_SHOW_PASSWORD')}
                className="min-h-11 min-w-11 inline-flex items-center justify-center absolute end-1.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-primary motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page rounded-lg"
              >
                {show ? (
                  <EyeOff size={18} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye size={18} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <p id={`manager-profile-${field}-error`} role="alert" className="text-xs text-danger-text">
                {error.message && PASSWORD_VALIDATION_KEYS.has(error.message)
                  ? t(error.message)
                  : String(error.message ?? '')}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex justify-end">
        <button
          data-testid="manager_profile-manager-profile-main-button-submit-2"
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className={SUBMIT_BUTTON_CLASS}
        >
          {isSubmitting ? (
            <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Lock size={18} strokeWidth={2} aria-hidden="true" />
          )}
          {t('COPY_UPDATE_PASSWORD')}
        </button>
      </div>
    </form>
  );
}
