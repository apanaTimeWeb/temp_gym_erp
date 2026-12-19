'use client';

// DATA FLOW: Superadmin Features route → feature query + dedicated mutation hooks → UI.
// RESPONSIBILITY: Owns feature flag/release-note server-state query and composes isolated mutation contracts.


import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation';
import { useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation';
import { createSuperadminPlatformConfigurationFeaturesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/utils/SuperadminPlatformConfigurationFeaturesManagementFormApiErrors';

export function useSuperadminPlatformConfigurationFeaturesManagementData() {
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
    queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedAll(scope),
    queryFn: async () => {
      const response = await featuresApi.fetchFeatures();
      if (!response.success) throw createSuperadminPlatformConfigurationFeaturesManagementFormApiError(response);
      return response.data;
    },
  });
  const statusMutation = useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation();
  const updateMutation = useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation();

  return {
    data: query.data,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    updateFeatureFlagStatus: statusMutation.mutateAsync,
    isUpdatingFeatureFlagStatus: statusMutation.isPending,
    updateFlag: updateMutation.mutateAsync,
    isUpdatingFeatureFlagMetadata: updateMutation.isPending,
    refetch: query.refetch,
  };
}
