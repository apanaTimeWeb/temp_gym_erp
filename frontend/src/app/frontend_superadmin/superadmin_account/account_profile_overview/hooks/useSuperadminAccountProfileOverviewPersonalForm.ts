'use client';

// DATA FLOW: SuperadminAccountProfileData → useSuperadminAccountProfileOverviewPersonalForm → SuperadminAccountProfileOverviewPersonalForm.
// RESPONSIBILITY: Manages RHF v7 + Zod form state, unsaved-changes guard, phone sanitization, first-invalid focus, and server 400 field error mapping.

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { FieldErrors } from 'react-hook-form';

import { TIMEZONE_OPTIONS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/constants/superadmin_account_profile_overview.constants';
import { useSuperadminAccountProfileOverviewUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewUnsavedChangesGuard';
import { personalSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_personal_form.schemas';
import { applySuperadminAccountProfileOverviewFormApiErrors } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';

import type {
  SuperadminAccountProfilePersonalFormProps,
  SuperadminAccountProfilePersonalFormValues,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview_personal_form.types';

const FORM_FIELDS = ['name', 'phone', 'timezone', 'language'] as const;

/**
 * @description Encapsulates React Hook Form v7 + Zod validation, unsaved-changes guard, and server error mapping for personal profile edits.
 * @dependencies Uses zodResolver, personalSchema, useUnsavedChangesGuard, and applySuperadminAccountProfileOverviewFormApiErrors.
 * @edge-case Reconciles server baseline updates without discarding unsaved dirty edits; scrolls to and focuses the topmost invalid control on submit failure.
 */
export function useSuperadminAccountProfileOverviewPersonalForm({
  profile,
  onSave,
}: Pick<SuperadminAccountProfilePersonalFormProps, 'profile' | 'onSave'>) {
  const t = useTranslations('superadmin_account_profile_overview');

  const normalizedTimezone = TIMEZONE_OPTIONS.find((tz) => tz === profile.timezone) ?? 'Asia/Kolkata';
  const normalizedLanguage = profile.language === 'hi' ? 'hi' : 'en';

  const profileValues: SuperadminAccountProfilePersonalFormValues = {
    name: profile.name,
    phone: profile.phone ?? '',
    timezone: normalizedTimezone,
    language: normalizedLanguage,
  };

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SuperadminAccountProfilePersonalFormValues>({
    resolver: zodResolver(personalSchema),
    defaultValues: profileValues,
    values: profileValues,
    resetOptions: { keepDirtyValues: true },
  });

  useSuperadminAccountProfileOverviewUnsavedChangesGuard(isDirty, t('ui.unsaved_profile_changes_leave'));

  const handleSave = async (values: SuperadminAccountProfilePersonalFormValues): Promise<void> => {
    try {
      await onSave(values);
      reset(values);
    } catch (error: unknown) {
      applySuperadminAccountProfileOverviewFormApiErrors(
        error,
        setError,
        FORM_FIELDS,
        t('ui.action_failed_retry'),
      );
    }
  };

  const handleInvalid = (fieldErrors: FieldErrors<SuperadminAccountProfilePersonalFormValues>): void => {
    const firstInvalid = FORM_FIELDS.find((field) => Boolean(fieldErrors[field]));
    if (!firstInvalid) return;
    setFocus(firstInvalid);
    if (typeof document !== 'undefined') {
      const target = document.querySelector(`[name="${firstInvalid}"]`);
      if (target instanceof HTMLElement && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  };

  const sanitizePhoneValue = (rawValue: string): string => rawValue.replace(/[^\d+\s().-]/g, '').slice(0, 24);

  return {
    register,
    errors,
    isSubmitting,
    handleFormSubmit: handleSubmit(handleSave, handleInvalid),
    sanitizePhoneValue,
  };
}
