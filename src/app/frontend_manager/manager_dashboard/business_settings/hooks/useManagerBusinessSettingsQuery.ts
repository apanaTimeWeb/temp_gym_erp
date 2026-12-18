// DATA FLOW: Settings page → tenant-scoped ManagerBusinessSettingsQuery → ManagerBusinessSettingsApi → TanStack Query server state.
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerBusinessSettingsApi } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.api';
import { ManagerBusinessSettingsQueryKeys } from '@/app/frontend_manager/manager_dashboard/business_settings/api/manager_business_settings.query_keys';

const SETTINGS_STALE_TIME_MS = 120_000;
const SETTINGS_GC_TIME_MS = 600_000;

/**
 * @description Reads tenant-scoped Manager settings through the module API and TanStack Query server-state boundary.
 * @dependencies Uses ManagerBusinessSettingsApi, ManagerBusinessSettingsQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real backend errors surface without raw JS details.
 */
export function useManagerBusinessSettingsQuery() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerBusinessSettingsQueryKeys.current(scope),
    queryFn: async () => {
      const response = await ManagerBusinessSettingsApi.fetchSettings();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    staleTime: SETTINGS_STALE_TIME_MS,
    gcTime: SETTINGS_GC_TIME_MS,
  });
}
