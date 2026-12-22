// RESPONSIBILITY: Pure view component for Superadmin password updates and 2FA toggle; delegates state and validation to useSuperadminAccountSecurityForm.
'use client';

import { Eye, EyeOff, Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH } from '@/app/frontend_superadmin/superadmin_account/account_security/constants/superadmin_account_security.constants';
import { useSuperadminAccountSecurityForm } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityForm';

import type {
  SuperadminAccountProfileSecurityFormProps,
  SuperadminAccountProfileSecurityFormValues,
} from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security_security_form.types';

/**
 * @description Renders password-change inputs with visibility toggles and password-confirmed 2FA controls.
 * @dependencies Uses useSuperadminAccountSecurityForm and semantic design-system tokens only.
 * @edge-case Keeps primary action buttons clickable on empty/invalid inputs to trigger accessible inline error announcements and focus management.
 */
export default function SuperadminAccountSecurityForm({
  profile,
  isSavingPassword,
  isTogglingTwoFA,
  onSavePassword,
  onToggle2FA,
}: SuperadminAccountProfileSecurityFormProps) {
  const t = useTranslations('superadmin_account_security');
  const {
    register,
    errors,
    isSubmitting,
    handleFormSubmit,
    showCurrent,
    toggleShowCurrent,
    showNew,
    toggleShowNew,
    showConfirm,
    toggleShowConfirm,
    twoFAPassword,
    handleTwoFAPasswordChange,
    showTwoFAPassword,
    toggleShowTwoFAPassword,
    twoFAFieldError,
    twoFAServerError,
    twoFAInputRef,
    handleToggle2FA,
  } = useSuperadminAccountSecurityForm({ profile, onSavePassword, onToggle2FA });

  const isPasswordPending = isSavingPassword || isSubmitting;
  const baseInputClass =
    'min-h-11 w-full px-4 py-2.5 pe-12 bg-input border rounded-lg text-sm text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out';

  const passwordFields: ReadonlyArray<{
    id: keyof SuperadminAccountProfileSecurityFormValues;
    label: string;
    show: boolean;
    toggle: () => void;
    autoComplete: string;
  }> = [
    {
      id: 'currentPassword',
      label: t('ui.current_password_6c0a4d8'),
      show: showCurrent,
      toggle: toggleShowCurrent,
      autoComplete: 'current-password',
    },
    {
      id: 'newPassword',
      label: t('ui.new_password_054361c'),
      show: showNew,
      toggle: toggleShowNew,
      autoComplete: 'new-password',
    },
    {
      id: 'confirmPassword',
      label: t('ui.confirm_new_password_0cd5102'),
      show: showConfirm,
      toggle: toggleShowConfirm,
      autoComplete: 'new-password',
    },
  ];

  return (
    <div className="min-w-0 space-y-8">
      <div>
        <h2 className="text-section-title font-semibold text-text-primary mb-4">
          {t('ui.change_password_a006714')}
        </h2>
        <form
          onSubmit={handleFormSubmit}
          noValidate
          className="space-y-4"
          data-testid="superadmin_account_security-password-form"
        >
          {errors.root?.server?.message ? (
            <p role="alert" className="rounded-md border border-danger-text bg-danger-bg p-3 text-sm text-danger-text">
              {String(errors.root.server.message)}
            </p>
          ) : null}

          {passwordFields.map(({ id, label, show, toggle, autoComplete }, index) => {
            const fieldError = errors[id];
            const errorId = `superadmin_account_security-${id}-error`;
            return (
              <div key={id}>
                <label
                  htmlFor={`superadmin_account_security-${id}`}
                  className="block text-sm font-medium text-text-secondary mb-1.5"
                >
                  {label}{' '}
                  <span className="text-danger-text" aria-hidden="true">
                    {t('ui.text_3389dae3')}
                  </span>
                </label>
                <div className="relative">
                  <input
                    id={`superadmin_account_security-${id}`}
                    {...register(id)}
                    type={show ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    maxLength={SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? errorId : undefined}
                    className={`${baseInputClass} ${fieldError ? 'border-danger-text' : 'border-border-input'}`}
                    data-testid={`superadmin_account_security-password-field-${index}`}
                  />
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label={show ? t('ui.hide_password_db87709') : t('ui.show_password_636b860')}
                    className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-1 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card rounded-md motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
                    data-testid={`superadmin_account_security-password-toggle-${index}`}
                  >
                    {show ? (
                      <EyeOff size={18} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Eye size={18} strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldError && (
                  <p
                    className="mt-1 text-xs text-danger-text"
                    role="alert"
                    id={errorId}
                    data-testid={`superadmin_account_security-password-error-${index}`}
                  >
                    {fieldError.type === 'server'
                      ? String(fieldError.message)
                      : t(fieldError.message ? String(fieldError.message) : 'validation.invalid')}
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap justify-end pt-1">
            <button
              type="submit"
              disabled={isPasswordPending}
              aria-busy={isPasswordPending}
              className="min-h-11 min-w-36 max-w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-semibold text-sm rounded-lg motion-safe:transition-colors motion-safe:duration-base disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
              data-testid="superadmin_account_security-password-submit"
            >
              {isPasswordPending && (
                <Loader2 size={18} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
              )}
              {isPasswordPending ? t('ui.updating') : t('ui.update_password_e103e58')}
            </button>
          </div>
        </form>
      </div>

      <div className="border-t border-border pt-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="text-section-title font-semibold text-text-primary break-words">
              {t('ui.two_factor_authentication_24fffe8')}
            </h2>
            <p className="text-sm text-text-secondary mt-0.5 break-words">
              {profile.twoFactorEnabled
                ? t('ui.your_account_is_protected_with_2fa_e77aa35')
                : t('ui.add_an_extra_layer_of_security_to_your_account_dcbb1ad')}
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 self-start ${
              profile.twoFactorEnabled ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'
            }`}
          >
            {profile.twoFactorEnabled ? (
              <>
                <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.enabled_b81fd59')}
              </>
            ) : (
              <>
                <ShieldOff size={18} strokeWidth={2} aria-hidden="true" />
                {t('ui.disabled_8532813')}
              </>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {twoFAServerError && (
            <p role="alert" className="rounded-md border border-danger-text bg-danger-bg p-3 text-sm text-danger-text">
              {twoFAServerError}
            </p>
          )}

          <div>
            <label
              htmlFor="superadmin_account_security-2fa-password"
              className="block text-sm font-medium text-text-secondary mb-1.5"
            >
              {t('ui.confirm_with_your_password_88e3b2f')}{' '}
              <span className="text-danger-text" aria-hidden="true">
                {t('ui.text_3389dae3')}
              </span>
            </label>
            <div className="relative max-w-sm">
              <input
                ref={twoFAInputRef}
                id="superadmin_account_security-2fa-password"
                type={showTwoFAPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={SUPERADMIN_ACCOUNT_SECURITY_PASSWORD_MAX_LENGTH}
                value={twoFAPassword}
                onChange={(e) => handleTwoFAPasswordChange(e.target.value)}
                placeholder={t('ui.enter_your_current_password_057aa0c')}
                aria-required="true"
                aria-invalid={Boolean(twoFAFieldError)}
                aria-describedby={twoFAFieldError ? 'superadmin_account_security-2fa-password-error' : undefined}
                className={`${baseInputClass} ${twoFAFieldError ? 'border-danger-text' : 'border-border-input'}`}
                data-testid="superadmin_account_security-2fa-password-input"
              />
              <button
                type="button"
                onClick={toggleShowTwoFAPassword}
                aria-label={showTwoFAPassword ? t('ui.hide_password_db87709') : t('ui.show_password_636b860')}
                className="min-w-11 min-h-11 inline-flex items-center justify-center absolute end-1 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card rounded-md motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
                data-testid="superadmin_account_security-2fa-password-toggle"
              >
                {showTwoFAPassword ? (
                  <EyeOff size={18} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye size={18} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
            {twoFAFieldError && (
              <p
                id="superadmin_account_security-2fa-password-error"
                className="mt-1 text-xs text-danger-text"
                role="alert"
                data-testid="superadmin_account_security-2fa-password-error"
              >
                {twoFAFieldError}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleToggle2FA()}
            disabled={isTogglingTwoFA}
            aria-busy={isTogglingTwoFA}
            className={`min-h-11 min-w-36 max-w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-lg motion-safe:transition-colors motion-safe:duration-base disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer ${
              profile.twoFactorEnabled ? 'bg-danger text-on-danger' : 'bg-success text-on-success'
            }`}
            data-testid="superadmin_account_security-2fa-submit"
          >
            {isTogglingTwoFA && (
              <Loader2 size={18} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
            )}
            {profile.twoFactorEnabled ? t('ui.disable_2fa_dc13dc6') : t('ui.enable_2fa_15a956f')}
          </button>
        </div>
      </div>
    </div>
  );
}
