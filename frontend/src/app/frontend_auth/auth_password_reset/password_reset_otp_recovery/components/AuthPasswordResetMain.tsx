'use client';
// RESPONSIBILITY: Primary layout container orchestrating the 3-step self-service OTP password reset flow.
// DATA FLOW: useAuthPasswordResetFlow -> active step form -> canonical apiFetch<T>.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, ShieldCheck } from 'lucide-react';

import { AuthPasswordResetConfirmForm } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/components/AuthPasswordResetConfirmForm';
import { AuthPasswordResetRequestForm } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/components/AuthPasswordResetRequestForm';
import { AuthPasswordResetVerifyForm } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/components/AuthPasswordResetVerifyForm';
import { AUTH_PASSWORD_RESET_ROUTES } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/config/auth_password_reset.url_config';
import { AUTH_PASSWORD_RESET_STEPS } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/constants/auth_password_reset.constants';
import { useAuthPasswordResetFlow } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/hooks/useAuthPasswordResetFlow';

export default function AuthPasswordResetMain() {
  const t = useTranslations('AUTH_PASSWORD_RESET');
  const flow = useAuthPasswordResetFlow();

  return (
    <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-dialog p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle flex items-center justify-center shrink-0">
            {flow.step === AUTH_PASSWORD_RESET_STEPS.DONE ? (
              <CheckCircle2 size={20} className="text-success-text" aria-hidden="true" />
            ) : flow.step === AUTH_PASSWORD_RESET_STEPS.VERIFY ? (
              <ShieldCheck size={20} className="text-primary-text" aria-hidden="true" />
            ) : flow.step === AUTH_PASSWORD_RESET_STEPS.CONFIRM ? (
              <KeyRound size={20} className="text-primary-text" aria-hidden="true" />
            ) : (
              <Mail size={20} className="text-primary-text" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-text-primary">{t('PAGE_TITLE')}</h1>
            <p className="text-xs text-secondary">{t(`SUBTITLES.${flow.step}`)}</p>
          </div>
        </div>

        {flow.errorMsg && (
          <div
            role="alert"
            data-testid="auth-reset-error-alert"
            className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text"
          >
            {flow.errorMsg}
          </div>
        )}
        {flow.infoMsg && flow.step !== AUTH_PASSWORD_RESET_STEPS.DONE && (
          <div
            role="status"
            data-testid="auth-reset-info-alert"
            className="rounded-xl border border-border bg-info-bg px-3 py-2 text-xs text-info-text"
          >
            {flow.infoMsg}
          </div>
        )}

        {flow.step === AUTH_PASSWORD_RESET_STEPS.REQUEST && (
          <AuthPasswordResetRequestForm busy={flow.busy} onSubmitEmail={flow.submitEmail} />
        )}
        {flow.step === AUTH_PASSWORD_RESET_STEPS.VERIFY && (
          <AuthPasswordResetVerifyForm
            busy={flow.busy}
            onSubmitOtp={flow.submitOtp}
            onStartOver={flow.resetToStart}
          />
        )}
        {flow.step === AUTH_PASSWORD_RESET_STEPS.CONFIRM && (
          <AuthPasswordResetConfirmForm
            busy={flow.busy}
            onSubmitPassword={flow.submitNewPassword}
          />
        )}

        {flow.step === AUTH_PASSWORD_RESET_STEPS.DONE && (
          <div className="space-y-4">
            <div
              role="status"
              data-testid="auth-reset-done-banner"
              className="rounded-xl border border-success bg-success-bg px-4 py-3 text-sm text-success-text"
            >
              {flow.infoMsg}
            </div>
            <Link
              href={AUTH_PASSWORD_RESET_ROUTES.LOGIN}
              data-testid="auth-reset-back-login"
              className="w-full min-h-11 inline-flex items-center justify-center rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors"
            >
              {t('ACTIONS.RETURN_TO_LOGIN')}
            </Link>
          </div>
        )}

        {flow.step !== AUTH_PASSWORD_RESET_STEPS.DONE && (
          <div className="pt-2 border-t border-border">
            <Link
              href={AUTH_PASSWORD_RESET_ROUTES.LOGIN}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-secondary hover:text-text-primary motion-safe:transition-colors"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              {t('ACTIONS.BACK_TO_LOGIN')}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
