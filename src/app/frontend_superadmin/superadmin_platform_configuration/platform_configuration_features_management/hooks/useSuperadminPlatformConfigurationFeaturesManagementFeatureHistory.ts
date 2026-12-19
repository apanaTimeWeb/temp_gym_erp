'use client';
// DATA FLOW: Inputs enter useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns server-state loading for feature-flag change history and exposes query state to the history view.
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { createSuperadminPlatformConfigurationFeaturesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/utils/SuperadminPlatformConfigurationFeaturesManagementFormApiErrors';

export function useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory(flagId: string | null) {
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    userId: user?.id ?? null,
    role: user?.role ?? null,
  };
  return useQuery({
    queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedHistory(scope, flagId ?? ''),
    queryFn: async () => {
      const response = await featuresApi.fetchFeatureFlagHistory(flagId as string);
      if (!response.success) {
        throw createSuperadminPlatformConfigurationFeaturesManagementFormApiError(response, 'Failed to load feature history');
      }
      return response;
    },
    enabled: Boolean(flagId),
  });
}
