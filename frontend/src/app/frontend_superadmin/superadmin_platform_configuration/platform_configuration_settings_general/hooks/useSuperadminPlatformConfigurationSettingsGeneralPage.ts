'use client';
// DATA FLOW: Owning feature API/query/store state → useSuperadminPlatformConfigurationSettingsGeneralPage → consuming feature component.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { settingsApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/api/superadmin_platform_configuration_settings_general.query_keys';
import { useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation';
import { redactSensitivePlatformSettingValues } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/schemas/superadmin_platform_configuration_settings_general_contract.schemas';
import {
  sanitizeSuperadminPlatformConfigurationSettingsMessage,
  SuperadminPlatformConfigurationSettingsDomainError,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/utils/SuperadminPlatformConfigurationSettingsGeneralFeedback';

/**
 * @description Owns actor/tenant-scoped platform settings query state and delegates persistence to the mutation hook.
 * @dependencies Uses the module query-key registry, API read contract, and module-owned update mutation.
 * @edge-case Keeps server state in TanStack Query, redacts secret values, and reuses one idempotency key per save intent.
 */
export function useSuperadminPlatformConfigurationSettingsGeneralPage() {
  const t = useTranslations('superadmin_platform_configuration_settings');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.tenantId, user?.id, user?.role],
  );
  const query = useQuery({
    queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_SETTINGS_QUERY_KEYS.scopedAll(scope),
    queryFn: async () => {
      const loadFallback = t('ui.platform_settings_could_not_be_loaded_00f9abd2');
      const response = await settingsApi.fetchSettings();
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminPlatformConfigurationSettingsDomainError(
            sanitizeSuperadminPlatformConfigurationSettingsMessage(
              response.message,
              response.statusCode,
              loadFallback,
            ),
            response.statusCode,
          );
        }
        throw new Error(loadFallback);
      }
      if (!Array.isArray(response.data)) throw new Error(t('ui.invalid_settings_response'));
      // Redact secret-bearing values before TanStack Query caches the response.
      return { ...response, data: redactSensitivePlatformSettingValues(response.data) };
    },
  });
  const { updateSetting, isUpdating, updateError, variables } = useSuperadminPlatformConfigurationSettingsGeneralUpdateMutation();
  return { query, updateSetting, isUpdating, updateError, variables };
}
