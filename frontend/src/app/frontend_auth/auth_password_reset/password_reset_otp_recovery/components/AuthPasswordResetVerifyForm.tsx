'use client';
// RESPONSIBILITY: Step 2 6-digit OTP verification form using RHF v7 + Zod v4 with digit sanitization.
// DATA FLOW: Numeric 6-digit input -> RHF zodResolver -> onSubmitOtp -> parent flow hook.

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';

import { useAuthPasswordResetUnsavedGuard } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/hooks/useAuthPasswordResetUnsavedGuard';
import {
  verifyOtpFormSchema,
  type VerifyOtpFormValues,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/schemas/auth_password_reset.schemas';

export interface AuthPasswordResetVerifyFormProps {
  busy: boolean;
  onSubmitOtp: (otpCode: string) => Promise<void>;
  onStartOver: () => void;
}

export function AuthPasswordResetVerifyForm({
  busy,
  onSubmitOtp,
  onStartOver,
}: AuthPasswordResetVerifyFormProps) {
  const t = useTranslations('AUTH_PASSWORD_RESET');
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpFormSchema),
    defaultValues: { otpCode: '' },
    shouldFocusError: true,
  });

  useAuthPasswordResetUnsavedGuard(isDirty);

  const errorMessage = errors.otpCode?.message ? t(errors.otpCode.message) : '';

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(async (values) => onSubmitOtp(values.otpCode))(e)}
      className="space-y-4"
    >
      <div>
        <label
          htmlFor="reset-otp"
          className="block text-xs font-semibold text-secondary uppercase mb-1.5"
        >
          {t('LABELS.OTP')}
        </label>
        <Controller
          name="otpCode"
          control={control}
          render={({ field }) => (
            <input
              id="reset-otp"
              ref={field.ref}
              name={field.name}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t('PLACEHOLDERS.OTP')}
              aria-invalid={Boolean(errors.otpCode)}
              aria-describedby={errors.otpCode ? 'reset-otp-error' : undefined}
              data-testid="auth-reset-otp"
              className="w-full min-h-11 px-3 py-2.5 bg-input border border-border-input rounded-xl text-sm tracking-widest tabular-nums text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            />
          )}
        />
        {errorMessage && (
          <p id="reset-otp-error" role="alert" className="mt-1.5 text-xs text-danger-text">
            {errorMessage}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={busy}
        data-testid="auth-reset-verify-submit"
        className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50"
      >
        {busy && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
        {t('ACTIONS.VERIFY_CODE')}
      </button>
      <button
        type="button"
        onClick={onStartOver}
        className="w-full min-h-11 text-xs font-medium text-secondary hover:text-text-primary motion-safe:transition-colors"
      >
        {t('ACTIONS.START_OVER')}
      </button>
    </form>
  );
}
