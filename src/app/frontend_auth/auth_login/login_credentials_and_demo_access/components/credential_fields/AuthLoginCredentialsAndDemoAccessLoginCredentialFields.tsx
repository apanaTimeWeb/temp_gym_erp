// RESPONSIBILITY: Renders Login email/password fields, remember toggle, password help note, and validation affordances; does not submit or navigate.
'use client';

import { useState } from 'react';

import { CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';

import { useTranslations } from 'next-intl';

import type { AuthLoginCredentialFieldsProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the credential controls using React Hook Form bindings supplied by the parent form hook.
 * @description Matches the obsidian split login inputs with clean labels, remember-me checkbox, and inline password-help disclosure.
 * @dependencies React Hook Form field registration, Login translations, and semantic design tokens.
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
      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-xs font-medium text-text-primary dark:text-slate-200">
          {t('FORM_EMAIL_LABEL')}
        </label>
        <div className="relative">
          <Mail size={16} strokeWidth={1.9} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary dark:text-slate-400" />
          <input
            id="login-email"
            data-testid="auth_login-form-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            disabled={isSubmitting}
            readOnly={isReadOnly}
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-10 text-sm font-medium text-text-primary outline-none placeholder:text-disabled motion-safe:transition-all motion-safe:duration-base ease-in-out hover:border-focus focus-visible:border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 read-only:border-dashed read-only:cursor-default dark:border-white/15 dark:bg-[#10131D]"
            placeholder={t('FORM_EMAIL_PLACEHOLDER')}
          />
          {emailIsValid && (
            <CheckCircle2 size={17} strokeWidth={2} aria-hidden="true" data-testid="auth_login-form-email-success" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-success" />
          )}
        </div>
        {errors.email && <p id="login-email-error" data-testid="auth_login-form-email-error" className="text-xs text-danger-text" role="alert">{errors.email.message}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="login-password" className="block text-xs font-medium text-text-primary dark:text-slate-200">
          {t('FORM_PASSWORD_LABEL')}
        </label>
        <div className="relative">
          <Lock size={16} strokeWidth={1.9} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary dark:text-slate-400" />
          <input
            id="login-password"
            data-testid="auth_login-form-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            {...register('password')}
            disabled={isSubmitting}
            readOnly={isReadOnly}
            required
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-16 text-sm font-medium text-text-primary outline-none placeholder:text-disabled motion-safe:transition-all motion-safe:duration-base ease-in-out hover:border-focus focus-visible:border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 read-only:border-dashed read-only:cursor-default dark:border-white/15 dark:bg-[#10131D]"
            placeholder={t('FORM_PASSWORD_PLACEHOLDER')}
          />
          {passwordIsValid && (
            <CheckCircle2 size={17} strokeWidth={2} aria-hidden="true" data-testid="auth_login-form-password-success" className="pointer-events-none absolute right-11 top-1/2 -translate-y-1/2 text-success" />
          )}
          <button
            type="button"
            data-testid="auth_login-form-password-toggle"
            aria-label={showPassword ? t('HIDE_PASSWORD') : t('SHOW_PASSWORD')}
            aria-pressed={showPassword}
            disabled={isSubmitting || isReadOnly}
            onClick={onTogglePassword}
            className="absolute right-1 top-1/2 flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-lg text-secondary motion-safe:transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400"
          >
            {showPassword ? <EyeOff size={17} strokeWidth={1.9} aria-hidden="true" /> : <Eye size={17} strokeWidth={1.9} aria-hidden="true" />}
          </button>
        </div>
        {errors.password && <p id="login-password-error" data-testid="auth_login-form-password-error" className="text-xs text-danger-text" role="alert">{errors.password.message}</p>}
      </div>

      <div className="flex items-center justify-between pt-0.5">
        <label htmlFor="login-remember" className="inline-flex cursor-pointer items-center gap-2 text-xs text-secondary dark:text-slate-300">
          <input
            id="login-remember"
            type="checkbox"
            checked={rememberSession}
            onChange={(event) => setRememberSession(event.target.checked)}
            disabled={isSubmitting || isReadOnly}
            className="h-3.5 w-3.5 rounded border border-border bg-card accent-[#FF5A1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-white/25 dark:bg-[#10131D]"
          />
          <span>{t('REMEMBER_ME')}</span>
        </label>

        <button
          type="button"
          onClick={() => setShowResetHelp((prev) => !prev)}
          className="text-xs font-medium text-[#FF6B35] transition-colors hover:text-[#FF875B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t('FORGOT_PASSWORD')}
        </button>
      </div>

      {showResetHelp && (
        <p role="status" className="rounded-lg border border-border/80 bg-card/80 px-3 py-2 text-xs text-secondary dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
          {t('FORGOT_PASSWORD_HELP')}
        </p>
      )}
    </div>
  );
}
