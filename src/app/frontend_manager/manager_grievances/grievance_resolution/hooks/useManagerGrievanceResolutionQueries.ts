// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerGrievanceResolutionApi } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api';
import { ManagerGrievanceResolutionQueryKeys } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.query_keys';

const GRIEVANCE_STALE_TIME_MS = 60_000;
const GRIEVANCE_GC_TIME_MS = 300_000;

/**
 * @description Coordinates tenant- and user-scoped grievance ticket queries via ManagerGrievanceResolutionApi.
 * @dependencies Uses ManagerGrievanceResolutionApi, ManagerGrievanceResolutionQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real API failures surface instead of silently returning [].
 */
export function useManagerGrievanceResolutionTickets() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerGrievanceResolutionQueryKeys.lists(scope),
    queryFn: async () => {
      const response = await ManagerGrievanceResolutionApi.fetchGrievanceTickets();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load grievances');
      }
      return response.data ?? [];
    },
    staleTime: GRIEVANCE_STALE_TIME_MS,
    gcTime: GRIEVANCE_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}
