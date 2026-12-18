// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import { ManagerMaintenanceRequestsQueryKeys } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.query_keys';

const MAINTENANCE_STALE_TIME_MS = 60_000;
const MAINTENANCE_GC_TIME_MS = 300_000;

/**
 * @description Coordinates tenant- and user-scoped maintenance ticket queries through ManagerMaintenanceRequestsApi.
 * @dependencies Uses ManagerMaintenanceRequestsApi, ManagerMaintenanceRequestsQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError when !response.success so failed requests enter isError state instead of masquerading as empty.
 */
export function useManagerMaintenanceRequestsTickets() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerMaintenanceRequestsQueryKeys.lists(scope),
    queryFn: async () => {
      const response = await ManagerMaintenanceRequestsApi.fetchMaintenanceIssues();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load maintenance issues');
      }
      return response.data;
    },
    staleTime: MAINTENANCE_STALE_TIME_MS,
    gcTime: MAINTENANCE_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}
