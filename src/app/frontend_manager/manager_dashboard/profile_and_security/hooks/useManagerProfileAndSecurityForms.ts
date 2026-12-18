// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect, useRef, type FormEventHandler } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldPath } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { ManagerProfileAndSecurityValidationError } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import { useManagerProfileAndSecurityLogic } from '@/app/frontend_manager/manager_dashboard/profile_and_security/hooks/useManagerProfileAndSecurityLogic';
import { managerPasswordFormSchema, managerProfileFormSchema } from '@/app/frontend_manager/manager_dashboard/profile_and_security/schemas/manager_profile_and_security_form_forms.schemas';
import type { ManagerPasswordFormValues, ManagerProfileAndSecurityFormValues } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security_form.types';

/**
 * @description Coordinates personal and security password forms while keeping view components free from form lifecycle code.
 * @dependencies Uses ManagerInfrastructureIdempotency, toast helpers, useManagerInfrastructureUnsavedChangesGuard, and useManagerProfileAndSecurityLogic.
 * @edge-case Reuses caller-scoped Idempotency-Key across failed retries until mutation succeeds.
 */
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

  // EFFECT: Hydrate profile form fields once user data arrives unless the user already edited the form.
  useEffect(() => {
    if (logic.user && !profileFormState.isDirty) {
      resetProfileForm({ name: logic.user.name, phone: logic.user.phone });
    }
  }, [logic.user, profileFormState.isDirty, resetProfileForm]);

  const isDirty = profileFormState.isDirty || passwordFormState.isDirty;
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(isDirty);
  const profileKeyRef = useRef<string | null>(null);
  const passwordKeyRef = useRef<string | null>(null);

  const handleTabChange = (next: typeof logic.activeTab) => {
    if (next === logic.activeTab) return;
    void confirmAndClose(() => logic.setActiveTab(next));
  };

  const submitProfile: FormEventHandler<HTMLFormElement> = (event) => {
    return profileForm.handleSubmit(async (values) => {
      try {
        profileForm.clearErrors('root');
        profileKeyRef.current ??= ManagerInfrastructureIdempotency();
        const response = await logic.profileMutation.mutateAsync({
          payload: values,
          idempotencyKey: profileKeyRef.current,
        });
        resetProfileForm(response.data ?? values);
        profileKeyRef.current = null;
        ManagerInfrastructureShowSuccessToast(
          response.message,
          `manager-profile-profile-${logic.user?.id ?? 'current'}-success`,
        );
      } catch (error: unknown) {
        if (error instanceof ManagerProfileAndSecurityValidationError && error.validationErrors?.length) {
          for (const item of error.validationErrors) {
            profileForm.setError(item.field as FieldPath<ManagerProfileAndSecurityFormValues>, { type: 'server', message: item.message });
          }
        }
        profileForm.setError('root', {
          type: 'server',
          message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')),
        });
        ManagerInfrastructureShowErrorToast(
          error,
          `manager-profile-profile-${logic.user?.id ?? 'current'}-error`,
        );
      }
    })(event);
  };

  const submitPassword: FormEventHandler<HTMLFormElement> = (event) => {
    return passwordForm.handleSubmit(async (values) => {
      try {
        passwordForm.clearErrors('root');
        passwordKeyRef.current ??= ManagerInfrastructureIdempotency();
        const response = await logic.passwordMutation.mutateAsync({
          payload: values,
          idempotencyKey: passwordKeyRef.current,
        });
        passwordKeyRef.current = null;
        resetPasswordForm();
        ManagerInfrastructureShowSuccessToast(
          response.message,
          `manager-profile-password-${logic.user?.id ?? 'current'}-success`,
        );
      } catch (error: unknown) {
        if (error instanceof ManagerProfileAndSecurityValidationError && error.validationErrors?.length) {
          for (const item of error.validationErrors) {
            passwordForm.setError(item.field as FieldPath<ManagerPasswordFormValues>, { type: 'server', message: item.message });
          }
        }
        passwordForm.setError('root', {
          type: 'server',
          message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')),
        });
        ManagerInfrastructureShowErrorToast(
          error,
          `manager-profile-password-${logic.user?.id ?? 'current'}-error`,
        );
      }
    })(event);
  };

  return { ...logic, profileForm, passwordForm, handleTabChange, submitProfile, submitPassword };
}
