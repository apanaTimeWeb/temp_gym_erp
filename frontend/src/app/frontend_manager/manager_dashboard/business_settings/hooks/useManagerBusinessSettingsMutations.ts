// DATA FLOW: Settings save intent → ManagerBusinessSettingsApi → tenant-scoped authoritative cache update.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerBusinessSettingsApi } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.api';
import {
  ManagerBusinessSettingsQueryKeys,
  type BusinessSettingsQueryTenantScope,
} from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.query_keys';
import { ManagerBusinessSettingsDomainError } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';
import type { ManagerAllSettings } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

export class ManagerBusinessSettingsMutationError extends ManagerBusinessSettingsDomainError {
  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage, validationErrors);
    this.name = 'ManagerBusinessSettingsMutationError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * @description Owns Manager settings persistence and reconciles authoritative server response into the tenant-scoped cache.
 */
export function useManagerBusinessSettingsMutations(scope: BusinessSettingsQueryTenantScope = {}) {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ draft, idempotencyKey }: { draft: ManagerAllSettings; idempotencyKey: string }) => {
      const response = await ManagerBusinessSettingsApi.updateSettings(draft, idempotencyKey);
      if (!response.success) {
        throw new ManagerBusinessSettingsMutationError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.validationErrors,
        );
      }
      return response;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(ManagerBusinessSettingsQueryKeys.current(scope), response);
      void queryClient.invalidateQueries({ queryKey: ManagerBusinessSettingsQueryKeys.scopedAll(scope) });
    },
  });
}
