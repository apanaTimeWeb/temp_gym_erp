'use client';
// DATA FLOW: Inputs enter useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns tenant-list server state for the Feature Flag canary rollout modal.


import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { createSuperadminPlatformConfigurationFeaturesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/utils/SuperadminPlatformConfigurationFeaturesManagementFormApiErrors';

import type { SuperadminPlatformConfigurationFeaturesTenant } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management.types';

export function useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData(isOpen: boolean) {
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    userId: user?.id ?? null,
    role: user?.role ?? null,
  };
  const query = useQuery({
    queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await featuresApi.fetchTenants();
      if (!response.success) throw createSuperadminPlatformConfigurationFeaturesManagementFormApiError(response);
      return response;
    },
    enabled: isOpen,
  });
  return {
    tenants: (query.data?.data as SuperadminPlatformConfigurationFeaturesTenant[] | undefined) ?? [],
    isPending: query.isPending,
    error: query.error,
    isError: query.isError,
    refetch: query.refetch,
  };
}
