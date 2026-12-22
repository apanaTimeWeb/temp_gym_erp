// DATA FLOW: Settings form draft → RHF+Zod validation + invalid-tab reveal/scroll/focus + unsaved guard → authoritative API save.
'use client';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors, type FieldPath } from 'react-hook-form';

import { EMPTY_MANAGER_BUSINESS_SETTINGS } from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings_form_defaults.constants';
import { useManagerBusinessSettingsLogic } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsLogic';
import { ManagerBusinessSettingsMutationError } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsMutations';
import { useManagerBusinessSettingsUnsavedGuard } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsUnsavedGuard';
import { managerBusinessSettingsFormSchema } from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import { getManagerBusinessSettingsErrorMessage } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';
import {
  showManagerBusinessSettingsErrorToast,
  showManagerBusinessSettingsSuccessToast,
} from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.error_toast';
import type {
  ManagerAllSettings,
  ManagerAllSettingsInput,
  SettingsTab,
} from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

function resolveFirstInvalidTab(errors: FieldErrors<ManagerAllSettingsInput>): SettingsTab | null {
  if (errors.preferences) return 'region';
  if (errors.gymProfile) return 'gym_profile';
  if (errors.operatingHours) return 'operating_hours';
  if (errors.membershipSettings) return 'membership_settings';
  if (errors.notificationTemplates) return 'notification_templates';
  return null;
}

/**
 * @description Coordinates settings RHF+Zod form lifecycle, unsaved-changes guard, server 400 validationErrors mapping, and invalid-tab reveal.
 */
export function useManagerBusinessSettingsForm(onRevealTab?: (tab: SettingsTab) => void) {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');
  const logic = useManagerBusinessSettingsLogic();
  const form = useForm<ManagerAllSettingsInput, unknown, ManagerAllSettings>({
    resolver: zodResolver(managerBusinessSettingsFormSchema),
    defaultValues: EMPTY_MANAGER_BUSINESS_SETTINGS,
  });

  const [invalidFocusToken, setInvalidFocusToken] = useState(0);

  // EFFECT: Sync authoritative server settings into RHF only when the user has no unsaved local edits.
  useEffect(() => {
    if (logic.settings && !form.formState.isDirty) form.reset(logic.settings);
  }, [form, form.formState.isDirty, logic.settings]);

  // EFFECT: Scroll and focus the topmost invalid field strictly after React commits any revealed tab panel.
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

  useManagerBusinessSettingsUnsavedGuard(form.formState.isDirty);

  const submit = form.handleSubmit(
    async (draft) => {
      try {
        form.clearErrors('root');
        const response = await logic.saveSettings(draft);
        form.reset(response.data ?? draft);
        showManagerBusinessSettingsSuccessToast(response.message, 'manager-settings-save-success');
      } catch (error: unknown) {
        if (error instanceof ManagerBusinessSettingsMutationError && error.validationErrors?.length) {
          for (const item of error.validationErrors) {
            form.setError(item.field as FieldPath<ManagerAllSettingsInput>, { type: 'server', message: item.message });
          }
        }
        const safeMessage = getManagerBusinessSettingsErrorMessage(error, t('TEXT_GENERIC_ERROR'));
        form.setError('root', { type: 'server', message: safeMessage });
        showManagerBusinessSettingsErrorToast(error, 'manager-settings-save-error', t('TEXT_GENERIC_ERROR'));
      }
    },
    (fieldErrors) => {
      const targetTab = resolveFirstInvalidTab(fieldErrors);
      if (targetTab && onRevealTab) {
        onRevealTab(targetTab);
      }
      form.setError('root', { type: 'manual', message: t('TEXT_VALIDATION_ERROR_SUMMARY') });
      setInvalidFocusToken((prev) => prev + 1);
    },
  );

  return { ...logic, form, submit };
}
