'use client';



import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { usePermissions } from '@/lib/usePermissions';

import { generateSuperadminApiKey } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management_api_crud.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management.query_keys';
import { createSuperadminPlatformConfigurationIntegrationsFormApiError } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/utils/SuperadminPlatformConfigurationIntegrationsManagementFormApiErrors';

import type { SuperadminGenerateApiKeyMutationInput } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/types/superadmin_platform_configuration_integrations_management_generate_api_key.types';

export function useSuperadminPlatformConfigurationIntegrationsManagementGenerateApiKey() {
  const t = useTranslations('superadmin_platform_configuration_integrations');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null };
  return useMutation({
    mutationFn: async ({ payload, idempotencyKey }: SuperadminGenerateApiKeyMutationInput) => {
      const response = await generateSuperadminApiKey(payload, idempotencyKey);
      if (!response.success) throw createSuperadminPlatformConfigurationIntegrationsFormApiError(response);
      return response;
    },
    retry: false,
    onSuccess: (response) => {
      toast.success(response.message || t('ui.api_key_generated_bdaad62'), { id: 'superadmin-integrations-api-key-success' });
      void queryClient.invalidateQueries({
        queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS.scopedOverview(scope),
      });
    },
    onError: () => {
      const message = t('ui.action_failed_retry');
      toast.error(message, { id: 'superadmin-integrations-api-key-error' });
    },
  });
}

