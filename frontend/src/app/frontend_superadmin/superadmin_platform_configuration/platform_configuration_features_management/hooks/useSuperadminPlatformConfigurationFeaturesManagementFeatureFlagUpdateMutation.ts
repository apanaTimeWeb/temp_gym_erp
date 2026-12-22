'use client';

// RESPONSIBILITY: Owns feature-flag update mutation and feature-list cache reconciliation.


import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { featuresApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/api/superadmin_platform_configuration_features_management.query_keys';
import { createSuperadminPlatformConfigurationFeaturesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/utils/SuperadminPlatformConfigurationFeaturesManagementFormApiErrors';

import type { SuperadminFeatureFlagUpdateMutationInput } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_mutation.types';

export function useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null };
  return useMutation({
    mutationFn: async (input: SuperadminFeatureFlagUpdateMutationInput) => {
      const response = await featuresApi.updateFeatureFlag(input.id, input.body, input.idempotencyKey);
      if (!response.success) throw createSuperadminPlatformConfigurationFeaturesManagementFormApiError(response);
      return response;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.scopedAll(scope) });
    },
  });
}
