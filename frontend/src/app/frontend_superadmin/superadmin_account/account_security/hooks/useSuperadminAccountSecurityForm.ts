'use client';

// DATA FLOW: SuperadminAccountSecurityForm props → useSuperadminAccountSecurityForm → SuperadminAccountSecurityForm view.
// RESPONSIBILITY: Owns RHF v7 + Zod password form state, first-invalid focus, unsaved-changes guard, and composes 2FA form controls.

import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { FieldErrors } from 'react-hook-form';

import { useSuperadminAccountSecurityTwoFactorForm } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityTwoFactorForm';
import { useSuperadminAccountSecurityUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityUnsavedChangesGuard';
import { passwordSchema } from '@/app/frontend_superadmin/superadmin_account/account_security/schemas/superadmin_account_security_security_form.schemas';
import { applySuperadminAccountSecurityFormApiErrors } from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';

import type {
  SuperadminAccountProfileSecurityFormProps,
  SuperadminAccountProfileSecurityFormValues,
} from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security_security_form.types';

const PASSWORD_FIELDS = ['currentPassword', 'newPassword', 'confirmPassword'] as const;

/**
 * @description Manages password-change RHF v7 + Zod validation and composes 2FA controls for SuperadminAccountSecurityForm.
 * @dependencies Uses zodResolver, passwordSchema, useUnsavedChangesGuard, useSuperadminAccountSecurityTwoFactorForm, and FormApiErrors mapper.
 * @edge-case Focuses and scrolls to topmost invalid field on submit; delegates disable-2FA confirmation to useSuperadminAccountSecurityTwoFactorForm.
 */
export function useSuperadminAccountSecurityForm({
  profile,
  onSavePassword,
  onToggle2FA,
}: Pick<SuperadminAccountProfileSecurityFormProps, 'profile' | 'onSavePassword' | 'onToggle2FA'>) {
  const t = useTranslations('superadmin_account_security');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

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
  const twoFactor = useSuperadminAccountSecurityTwoFactorForm({ profile, onToggle2FA });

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
    ...twoFactor,
  };
}
