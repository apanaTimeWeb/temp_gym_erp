'use client';

// DATA FLOW: SuperadminAccountSecurityForm props → useSuperadminAccountSecurityForm → SuperadminAccountSecurityForm view.
// RESPONSIBILITY: Owns RHF v7 + Zod password form state, first-invalid focus, unsaved-changes guard, 2FA validation, and disable-2FA double confirmation.

import { useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { FieldErrors } from 'react-hook-form';

import { useSuperadminAccountSecurityUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityUnsavedChangesGuard';
import { passwordSchema } from '@/app/frontend_superadmin/superadmin_account/account_security/schemas/superadmin_account_security_security_form.schemas';
import { applySuperadminAccountSecurityFormApiErrors } from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import type {
  SuperadminAccountProfileSecurityFormProps,
  SuperadminAccountProfileSecurityFormValues,
} from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security_security_form.types';

const PASSWORD_FIELDS = ['currentPassword', 'newPassword', 'confirmPassword'] as const;

/**
 * @description Manages password-change RHF v7 + Zod validation and 2FA password-confirmed toggle with Rule 71 confirmation on disable.
 * @dependencies Uses zodResolver, passwordSchema, useConfirm(), useUnsavedChangesGuard, and FormApiErrors mapper.
 * @edge-case Focuses and scrolls to topmost invalid field on submit; confirms via useConfirm() before disabling 2FA.
 */
export function useSuperadminAccountSecurityForm({
  profile,
  onSavePassword,
  onToggle2FA,
}: Pick<SuperadminAccountProfileSecurityFormProps, 'profile' | 'onSavePassword' | 'onToggle2FA'>) {
  const t = useTranslations('superadmin_account_security');
  const { confirm } = useConfirm();

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [twoFAPassword, setTwoFAPassword] = useState('');
  const [showTwoFAPassword, setShowTwoFAPassword] = useState(false);
  const [twoFAFieldError, setTwoFAFieldError] = useState<string | null>(null);
  const [twoFAServerError, setTwoFAServerError] = useState<string | null>(null);
  const twoFAInputRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SuperadminAccountProfileSecurityFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  useSuperadminAccountSecurityUnsavedChangesGuard(isDirty, t('ui.unsaved_password_changes_leave'));

  const handlePasswordSubmit = async (values: SuperadminAccountProfileSecurityFormValues): Promise<void> => {
    try {
      const { currentPassword, newPassword } = values;
      // Confirmation is a client-side validation field only; never send it to the API.
      await onSavePassword({ currentPassword, newPassword });
      reset();
    } catch (error: unknown) {
      applySuperadminAccountSecurityFormApiErrors(error, setError, PASSWORD_FIELDS, t('ui.action_failed_retry'));
    }
  };

  const handlePasswordInvalid = (fieldErrors: FieldErrors<SuperadminAccountProfileSecurityFormValues>): void => {
    const firstInvalid = PASSWORD_FIELDS.find((field) => Boolean(fieldErrors[field]));
    if (!firstInvalid) return;
    setFocus(firstInvalid);
    if (typeof document !== 'undefined') {
      const target = document.querySelector(`[name="${firstInvalid}"]`);
      if (target instanceof HTMLElement && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  };

  const handleTwoFAPasswordChange = (value: string): void => {
    setTwoFAPassword(value);
    if (twoFAFieldError && value.trim()) setTwoFAFieldError(null);
    if (twoFAServerError) setTwoFAServerError(null);
  };

  const handleToggle2FA = async (): Promise<void> => {
    if (!twoFAPassword.trim()) {
      setTwoFAFieldError(t('ui.2fa_password_required'));
      twoFAInputRef.current?.focus();
      if (twoFAInputRef.current && typeof twoFAInputRef.current.scrollIntoView === 'function') {
        twoFAInputRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      return;
    }
    setTwoFAFieldError(null);
    setTwoFAServerError(null);

    if (profile.twoFactorEnabled) {
      const confirmed = await confirm({
        title: t('ui.disable_2fa_confirm_title'),
        message: t('ui.disable_2fa_confirm_message'),
        type: 'danger',
        confirmText: t('ui.disable_2fa_dc13dc6'),
        cancelText: t('actions.cancel'),
      });
      if (!confirmed) return;
    }

    try {
      await onToggle2FA({ enabled: !profile.twoFactorEnabled, password: twoFAPassword });
      setTwoFAPassword('');
    } catch (error: unknown) {
      const message =
        error instanceof Error && error.name === 'SuperadminAccountSecurityFormApiError' && error.message.trim()
          ? error.message
          : t('ui.action_failed_retry');
      setTwoFAServerError(message);
    }
  };

  return {
    register,
    errors,
    isSubmitting,
    handleFormSubmit: handleSubmit(handlePasswordSubmit, handlePasswordInvalid),
    showCurrent,
    toggleShowCurrent: () => setShowCurrent((v) => !v),
    showNew,
    toggleShowNew: () => setShowNew((v) => !v),
    showConfirm,
    toggleShowConfirm: () => setShowConfirm((v) => !v),
    twoFAPassword,
    handleTwoFAPasswordChange,
    showTwoFAPassword,
    toggleShowTwoFAPassword: () => setShowTwoFAPassword((v) => !v),
    twoFAFieldError,
    twoFAServerError,
    twoFAInputRef,
    handleToggle2FA,
  };
}
