'use client';
// RESPONSIBILITY: Step 1 email request form using RHF v7 + Zod v4 with unsaved guard and accessible error focus.
// DATA FLOW: User email -> RHF zodResolver -> onSubmitEmail -> parent flow hook.

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';

import { useAuthPasswordResetUnsavedGuard } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/hooks/useAuthPasswordResetUnsavedGuard';
import {
  requestResetFormSchema,
  type RequestResetFormValues,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/schemas/auth_password_reset.schemas';

export interface AuthPasswordResetRequestFormProps {
  busy: boolean;
  onSubmitEmail: (email: string) => Promise<void>;
}

export function AuthPasswordResetRequestForm({
  busy,
  onSubmitEmail,
}: AuthPasswordResetRequestFormProps) {
  const t = useTranslations('AUTH_PASSWORD_RESET');
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<RequestResetFormValues>({
    resolver: zodResolver(requestResetFormSchema),
    defaultValues: { email: '' },
    shouldFocusError: true,
  });

  useAuthPasswordResetUnsavedGuard(isDirty);

  const errorMessage = errors.email?.message ? t(errors.email.message) : '';

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(async (values) => onSubmitEmail(values.email))(e)}
      className="space-y-4"
    >
      <div>
        <label
          htmlFor="reset-email"
          className="block text-xs font-semibold text-secondary uppercase mb-1.5"
        >
          {t('LABELS.EMAIL')}
        </label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          placeholder={t('PLACEHOLDERS.EMAIL')}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'reset-email-error' : undefined}
          data-testid="auth-reset-email"
          {...register('email')}
          className="w-full min-h-11 px-3 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        />
        {errorMessage && (
          <p id="reset-email-error" role="alert" className="mt-1.5 text-xs text-danger-text">
            {errorMessage}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={busy}
        data-testid="auth-reset-request-submit"
        className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50"
      >
        {busy && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
        {t('ACTIONS.SEND_CODE')}
      </button>
    </form>
  );
}
