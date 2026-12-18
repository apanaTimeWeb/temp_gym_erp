// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldPath } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { EMPTY_MANAGER_BUSINESS_SETTINGS } from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings_form_defaults.constants';
import { useManagerBusinessSettingsLogic } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsLogic';
import { ManagerBusinessSettingsMutationError } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsMutations';
import { managerBusinessSettingsFormSchema } from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import type { ManagerAllSettings, ManagerAllSettingsInput } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

/**
 * @description Coordinates settings RHF+Zod form lifecycle, unsaved-changes guard, and server 400 validationErrors field mapping.
 * @dependencies Uses ManagerInfrastructureShowSuccessToast, ManagerInfrastructureShowErrorToast, ManagerUnsavedChangesGuard, useManagerBusinessSettingsLogic, and managerBusinessSettingsFormSchema.
 * @edge-case Maps backend validationErrors onto matching RHF fields and sets root errors for cross-tab validation or request-level failures.
 */
export function useManagerBusinessSettingsForm() {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');
  const logic = useManagerBusinessSettingsLogic();
  const form = useForm<ManagerAllSettingsInput, unknown, ManagerAllSettings>({
    resolver: zodResolver(managerBusinessSettingsFormSchema),
    defaultValues: EMPTY_MANAGER_BUSINESS_SETTINGS,
  });
// EFFECT: Syncs authoritative server settings into RHF only when the user has no unsaved local edits.
  useEffect(() => { if (logic.settings && !form.formState.isDirty) form.reset(logic.settings); }, [form, form.formState.isDirty, logic.settings]);
  useManagerInfrastructureUnsavedChangesGuard(form.formState.isDirty);
  const submit = form.handleSubmit(
    async (draft) => {
      try {
        form.clearErrors('root');
        const response = await logic.saveSettings(draft);
        form.reset(response.data ?? draft);
        ManagerInfrastructureShowSuccessToast(response.message, 'manager-settings-save-success');
      } catch (error: unknown) {
        if (error instanceof ManagerBusinessSettingsMutationError && error.validationErrors?.length) {
          for (const item of error.validationErrors) {
            form.setError(item.field as FieldPath<ManagerAllSettingsInput>, { type: 'server', message: item.message });
          }
        }
        form.setError('root', {
          type: 'server',
          message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')),
        });
        ManagerInfrastructureShowErrorToast(error, 'manager-settings-save-error');
      }
    },
    () => {
      form.setError('root', { type: 'manual', message: t('TEXT_VALIDATION_ERROR_SUMMARY') });
    },
  );
  return { ...logic, form, submit };
}
