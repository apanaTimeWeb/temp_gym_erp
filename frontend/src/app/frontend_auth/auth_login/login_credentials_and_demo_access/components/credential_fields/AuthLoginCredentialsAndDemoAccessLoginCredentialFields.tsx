// RESPONSIBILITY: Renders Login email/password fields, remember toggle, password help note, and validation affordances; does not submit or navigate.
'use client';

import { useState } from 'react';

import { CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';

import { useTranslations } from 'next-intl';

import type { AuthLoginCredentialFieldsProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the credential controls matching the crisp bordered dark inputs, remember checkbox, and password help button.
 * @description Owns only field layout, accessible errors, remember toggle state, and password visibility presentation.
 */
export default function AuthLoginCredentialFields({ form, isSubmitting, isReadOnly = false, showPassword, onTogglePassword }: AuthLoginCredentialFieldsProps) {
  const t = useTranslations('AUTH_LOGIN');
  const { register } = form;
  const { errors, touchedFields } = form.formState;
  const [rememberSession, setRememberSession] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const emailIsValid = Boolean(touchedFields.email && !errors.email && form.getValues('email'));
  const passwordIsValid = Boolean(touchedFields.password && !errors.password && form.getValues('password'));

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="login-email" className="block text-sm font-medium text-text-primary">
          {t('FORM_EMAIL_LABEL')}
        </label>
        <div className="relative">
          <Mail size={18} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            id="login-email"
            data-testid="auth_login-form-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            {...register('email')}
            disabled={isSubmitting}
            readOnly={isReadOnly}
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className="h-12 w-full rounded-xl border border-border-input bg-input pl-11 pr-10 text-base sm:text-sm font-normal text-text-primary outline-none placeholder:text-text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 read-only:border-dashed read-only:cursor-default"
            placeholder={t('FORM_EMAIL_PLACEHOLDER')}
          />
          {emailIsValid && (
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" data-testid="auth_login-form-email-success" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-success-text" />
          )}
        </div>
        {errors.email && <p id="login-email-error" data-testid="auth_login-form-email-error" className="text-xs text-danger-text" role="alert">{errors.email.message}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="login-password" className="block text-sm font-medium text-text-primary">
          {t('FORM_PASSWORD_LABEL')}
        </label>
        <div className="relative">
          <Lock size={18} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            id="login-password"
            data-testid="auth_login-form-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            maxLength={128}
            {...register('password')}
            disabled={isSubmitting}
            readOnly={isReadOnly}
            required
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            className="h-12 w-full rounded-xl border border-border-input bg-input pl-11 pr-16 text-base sm:text-sm font-normal text-text-primary outline-none placeholder:text-text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 read-only:border-dashed read-only:cursor-default"
            placeholder={t('FORM_PASSWORD_PLACEHOLDER')}
          />
          {passwordIsValid && (
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" data-testid="auth_login-form-password-success" className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 text-success-text" />
          )}
          <button
            type="button"
            data-testid="auth_login-form-password-toggle"
            aria-label={showPassword ? t('HIDE_PASSWORD') : t('SHOW_PASSWORD')}
            aria-pressed={showPassword}
            disabled={isSubmitting || isReadOnly}
            onClick={onTogglePassword}
            className="absolute right-1.5 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-text-secondary motion-safe:transition-colors motion-safe:duration-base hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {showPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
        {errors.password && <p id="login-password-error" data-testid="auth_login-form-password-error" className="text-xs text-danger-text" role="alert">{errors.password.message}</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <label htmlFor="login-remember" className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-text-secondary">
          <input
            id="login-remember"
            type="checkbox"
            checked={rememberSession}
            onChange={(event) => setRememberSession(event.target.checked)}
            disabled={isSubmitting || isReadOnly}
            className="h-4 w-4 cursor-pointer rounded border border-border-input bg-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          <span>{t('REMEMBER_ME')}</span>
        </label>

        <button
          type="button"
          onClick={() => setShowResetHelp((prev) => !prev)}
          className="min-h-11 cursor-pointer px-1 text-sm font-semibold text-primary-text motion-safe:transition-colors motion-safe:duration-base hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('FORGOT_PASSWORD')}
        </button>
      </div>

      {showResetHelp && (
        <p role="status" className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-text-secondary">
          {t('FORGOT_PASSWORD_HELP')}
        </p>
      )}
    </div>
  );
}
