'use client';
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { SuperadminPlatformConfigurationWhiteLabelingApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/api/superadmin_platform_configuration_white_labeling_settings.api';
import {
  buildSuperadminPlatformConfigurationWhiteLabelingScopeKey,
  SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/api/superadmin_platform_configuration_white_labeling_settings.query_keys';
import {
  sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage,
  SuperadminPlatformConfigurationWhiteLabelingDomainError,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/utils/SuperadminPlatformConfigurationWhiteLabelingSettingsFeedback';

import type { SuperadminPlatformConfigurationWhiteLabelingStatusFilter } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/constants/superadmin_platform_configuration_white_labeling_settings.constants';
import type { WhiteLabelDomainsListResponse } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/types/superadmin_platform_configuration_white_labeling_settings.types';

/**
 * @description Queries white-label domains with actor/tenant-scoped URL-synchronized cache keys.
 * @dependencies Uses the owning module API facade and query-key registry.
 * @edge-case Prevents cross-scope placeholderData leaks on session/tenant switches.
 */
export function useSuperadminPlatformConfigurationWhiteLabelingSettingsDomains(params: {
  search: string;
  status: SuperadminPlatformConfigurationWhiteLabelingStatusFilter;
}) {
  const t = useTranslations('superadmin_platform_configuration_white_labeling');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.tenantId, user?.id, user?.role],
  );
  const scopeKey = buildSuperadminPlatformConfigurationWhiteLabelingScopeKey(scope);

  return useQuery<WhiteLabelDomainsListResponse>({
    queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_QUERY_KEYS.scopedDomains(scope, params),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const loadFallback = t('ui.custom_domains_could_not_be_loaded_99f44225');
      const response = await SuperadminPlatformConfigurationWhiteLabelingApi.getDomains(params);
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminPlatformConfigurationWhiteLabelingDomainError(
            sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
              response.message,
              response.statusCode,
              loadFallback,
            ),
            response.statusCode,
          );
        }
        throw new Error(loadFallback);
      }
      return response;
    },
  });
}
