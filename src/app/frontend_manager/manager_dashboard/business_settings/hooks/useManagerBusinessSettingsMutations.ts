// DATA FLOW: Settings save intent → dedicated mutation hook → ManagerBusinessSettingsApi → TanStack Query authoritative cache → settings UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerBusinessSettingsApi } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.api';
import { ManagerBusinessSettingsQueryKeys } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.query_keys';
import type { ManagerAllSettings } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

export class ManagerBusinessSettingsMutationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage);
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Owns Manager settings persistence and reconciles the response into the canonical tenant-scoped settings query cache.
 * @dependencies Uses ManagerBusinessSettingsApi, ManagerBusinessSettingsQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerBusinessSettingsMutationError on !response.success so unsaved form state stays intact and 400 validationErrors map onto form fields.
 */
export function useManagerBusinessSettingsMutations() {
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useMutation({
    mutationFn: async ({ draft, idempotencyKey }: { draft: ManagerAllSettings; idempotencyKey: string }) => {
      const response = await ManagerBusinessSettingsApi.updateSettings(draft, idempotencyKey);
      if (!response.success) {
        throw new ManagerBusinessSettingsMutationError(response.message, response.validationErrors);
      }
      return response;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(ManagerBusinessSettingsQueryKeys.current(scope), response);
      void queryClient.invalidateQueries({ queryKey: ManagerBusinessSettingsQueryKeys.all });
    },
  });
}
