'use client';
// DATA FLOW: API → useSuperadminPlatformConfigurationIntegrationsManagementPage.ts → SuperadminPlatformConfigurationIntegrationsMain.tsx
// RESPONSIBILITY: Owns TanStack Query state for this Superadmin page.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { fetchIntegrations } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management_api_crud.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/api/superadmin_platform_configuration_integrations_management.query_keys';
import { createSuperadminPlatformConfigurationIntegrationsFormApiError } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/utils/SuperadminPlatformConfigurationIntegrationsManagementFormApiErrors';

export function useSuperadminPlatformConfigurationIntegrationsManagementPage() {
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
    queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_QUERY_KEYS.scopedOverview(scope),
    queryFn: async () => {
      const response = await fetchIntegrations();
      if (!response.success) {
        throw createSuperadminPlatformConfigurationIntegrationsFormApiError(response, 'Failed to load integrations');
      }
      return response;
    },
  });
  return { data: query.data?.data ?? null, isPending: query.isPending, isError: query.isError, refetch: query.refetch };
}
