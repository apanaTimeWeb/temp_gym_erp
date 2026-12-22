// DATA FLOW: Form drafts → RHF+Zod validation + signature-scoped UUIDv4 Idempotency-Key + invalid focus + unsaved guard → API mutations.
'use client';
import { useEffect, useRef, useState, type FormEventHandler } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldPath, type FieldValues, type UseFormReturn } from 'react-hook-form';

import { ManagerProfileAndSecurityValidationError } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import { useManagerProfileAndSecurityLogic } from '@/app/frontend_manager/manager_dashboard/profile_and_security/hooks/useManagerProfileAndSecurityLogic';
import { useManagerProfileAndSecurityUnsavedGuard } from '@/app/frontend_manager/manager_dashboard/profile_and_security/hooks/useManagerProfileAndSecurityUnsavedGuard';
import {
  managerPasswordFormSchema,
  managerProfileFormSchema,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/schemas/manager_profile_and_security_form_forms.schemas';
import type {
  ManagerPasswordFormValues,
  ManagerProfileAndSecurityFormValues,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security_form.types';
import { getManagerProfileAndSecurityErrorMessage } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';
import {
  showManagerProfileAndSecurityErrorToast,
  showManagerProfileAndSecuritySuccessToast,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.error_toast';
import {
  getProfileIntentIdempotencyKey,
  type ProfileIntentKeyRecord,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.idempotency';

function applyServerFormError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  toastId: string,
  fallbackMessage: string,
): void {
  if (error instanceof ManagerProfileAndSecurityValidationError && error.validationErrors?.length) {
    for (const item of error.validationErrors) {
      form.setError(item.field as FieldPath<T>, { type: 'server', message: item.message });
    }
  }
  form.setError('root', {
    type: 'server',
    message: getManagerProfileAndSecurityErrorMessage(error, fallbackMessage),
  });
  showManagerProfileAndSecurityErrorToast(error, toastId, fallbackMessage);
}

/** Coordinates personal and security password forms with signature-scoped UUIDv4 idempotency and commit-safe invalid focus. */
export function useManagerProfileAndSecurityForms() {
  const t = useTranslations('MANAGER_PROFILE_AND_SECURITY');
  const logic = useManagerProfileAndSecurityLogic();
  const profileForm = useForm<ManagerProfileAndSecurityFormValues>({
    resolver: zodResolver(managerProfileFormSchema),
    defaultValues: { name: '', phone: '' },
  });
  const passwordForm = useForm<ManagerPasswordFormValues>({
    resolver: zodResolver(managerPasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const { reset: resetProfileForm, formState: profileFormState } = profileForm;
  const { reset: resetPasswordForm, formState: passwordFormState } = passwordForm;
  const [invalidFocusToken, setInvalidFocusToken] = useState(0);

  // EFFECT: Hydrate profile form fields once user data arrives unless the user already edited the form.
  useEffect(() => {
    if (logic.user && !profileFormState.isDirty) {
      resetProfileForm({ name: logic.user.name, phone: logic.user.phone });
    }
  }, [logic.user, profileFormState.isDirty, resetProfileForm]);

  // EFFECT: Scroll and focus the topmost invalid input after validation errors commit.
  useEffect(() => {
    if (invalidFocusToken === 0) return undefined;
    const rafId = window.requestAnimationFrame(() => {
      const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!firstInvalid) return;
      if (typeof firstInvalid.scrollIntoView === 'function') {
        firstInvalid.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      firstInvalid.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [invalidFocusToken]);

  const { confirmAndClose } = useManagerProfileAndSecurityUnsavedGuard(
    profileFormState.isDirty || passwordFormState.isDirty,
  );
  const profileIntentRef = useRef<ProfileIntentKeyRecord | null>(null);
  const passwordIntentRef = useRef<ProfileIntentKeyRecord | null>(null);
  const userKey = logic.user?.id ?? 'current';
  const fallbackError = t('TEXT_GENERIC_ERROR');

  const handleTabChange = (next: typeof logic.activeTab) => {
    if (next === logic.activeTab) return;
    void confirmAndClose(() => logic.setActiveTab(next));
  };

  const handleInvalidSubmit = () => setInvalidFocusToken((prev) => prev + 1);

  const submitProfile: FormEventHandler<HTMLFormElement> = (event) =>
    profileForm.handleSubmit(async (values) => {
      try {
        profileForm.clearErrors('root');
        const idempotencyKey = getProfileIntentIdempotencyKey(profileIntentRef, values);
        const response = await logic.profileMutation.mutateAsync({ payload: values, idempotencyKey });
        resetProfileForm({ name: response.data?.name ?? values.name, phone: response.data?.phone ?? values.phone });
        profileIntentRef.current = null;
        showManagerProfileAndSecuritySuccessToast(response.message, `manager-profile-profile-${userKey}-success`);
      } catch (error: unknown) {
        applyServerFormError(profileForm, error, `manager-profile-profile-${userKey}-error`, fallbackError);
      }
    }, handleInvalidSubmit)(event);

  const submitPassword: FormEventHandler<HTMLFormElement> = (event) =>
    passwordForm.handleSubmit(async (values) => {
      try {
        passwordForm.clearErrors('root');
        const idempotencyKey = getProfileIntentIdempotencyKey(passwordIntentRef, values);
        const response = await logic.passwordMutation.mutateAsync({ payload: values, idempotencyKey });
        passwordIntentRef.current = null;
        resetPasswordForm();
        showManagerProfileAndSecuritySuccessToast(response.message, `manager-profile-password-${userKey}-success`);
      } catch (error: unknown) {
        applyServerFormError(passwordForm, error, `manager-profile-password-${userKey}-error`, fallbackError);
      }
    }, handleInvalidSubmit)(event);

  return { ...logic, profileForm, passwordForm, handleTabChange, submitProfile, submitPassword };
}
