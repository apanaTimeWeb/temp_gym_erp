'use client';
// RESPONSIBILITY: Step 3 new password confirmation form using RHF v7 + Zod v4 with password visibility toggles (Rule 23).
// DATA FLOW: New + confirm password -> RHF zodResolver -> onSubmitPassword -> parent flow hook.

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

import { useAuthPasswordResetUnsavedGuard } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/hooks/useAuthPasswordResetUnsavedGuard';
import {
  confirmResetFormSchema,
  type ConfirmResetFormValues,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/schemas/auth_password_reset.schemas';

export interface AuthPasswordResetConfirmFormProps {
  busy: boolean;
  onSubmitPassword: (newPassword: string) => Promise<void>;
}

export function AuthPasswordResetConfirmForm({
  busy,
  onSubmitPassword,
}: AuthPasswordResetConfirmFormProps) {
  const t = useTranslations('AUTH_PASSWORD_RESET');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ConfirmResetFormValues>({
    resolver: zodResolver(confirmResetFormSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
    shouldFocusError: true,
  });

  useAuthPasswordResetUnsavedGuard(isDirty);

  const newErr = errors.newPassword?.message ? t(errors.newPassword.message) : '';
  const confirmErr = errors.confirmPassword?.message ? t(errors.confirmPassword.message) : '';

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(async (values) => onSubmitPassword(values.newPassword))(e)}
      className="space-y-4"
    >
      <div>
        <label
          htmlFor="reset-new-password"
          className="block text-xs font-semibold text-secondary uppercase mb-1.5"
        >
          {t('LABELS.NEW_PASSWORD')}
        </label>
        <div className="relative">
          <input
            id="reset-new-password"
            type={showNew ? 'text' : 'password'}
            autoComplete="new-password"
            maxLength={128}
            aria-invalid={Boolean(errors.newPassword)}
            aria-describedby={errors.newPassword ? 'reset-new-password-error' : undefined}
            data-testid="auth-reset-new-password"
            {...register('newPassword')}
            className="w-full min-h-11 ps-3 pe-12 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          />
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            aria-label={showNew ? t('LABELS.HIDE_PASSWORD') : t('LABELS.SHOW_PASSWORD')}
            data-testid="auth-reset-toggle-new-password"
            className="absolute inset-y-0 end-0 w-11 inline-flex items-center justify-center text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-e-xl"
          >
            {showNew ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        {newErr && (
          <p id="reset-new-password-error" role="alert" className="mt-1.5 text-xs text-danger-text">
            {newErr}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="reset-confirm-password"
          className="block text-xs font-semibold text-secondary uppercase mb-1.5"
        >
          {t('LABELS.CONFIRM_PASSWORD')}
        </label>
        <div className="relative">
          <input
            id="reset-confirm-password"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            maxLength={128}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'reset-confirm-password-error' : undefined}
            data-testid="auth-reset-confirm-password"
            {...register('confirmPassword')}
            className="w-full min-h-11 ps-3 pe-12 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? t('LABELS.HIDE_PASSWORD') : t('LABELS.SHOW_PASSWORD')}
            data-testid="auth-reset-toggle-confirm-password"
            className="absolute inset-y-0 end-0 w-11 inline-flex items-center justify-center text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-e-xl"
          >
            {showConfirm ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        {confirmErr && (
          <p id="reset-confirm-password-error" role="alert" className="mt-1.5 text-xs text-danger-text">
            {confirmErr}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={busy}
        data-testid="auth-reset-confirm-submit"
        className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50"
      >
        {busy && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
        {t('ACTIONS.UPDATE_PASSWORD')}
      </button>
    </form>
  );
}
