// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerProfileAndSecurityApi } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import { ManagerProfileAndSecurityQueryKeys } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.query_keys';

const PROFILE_STALE_TIME_MS = 120_000;
const PROFILE_GC_TIME_MS = 600_000;

/**
 * @description Coordinates tenant- and user-scoped profile server-state reads through ManagerProfileAndSecurityApi and TanStack Query.
 * @dependencies Uses ManagerProfileAndSecurityApi, ManagerProfileAndSecurityQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Preserves explicit loading, error, retry, and tenant isolation guarantees defined by the feature contract.
 */
export function useManagerProfileAndSecurityQuery() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerProfileAndSecurityQueryKeys.current(scope),
    queryFn: async () => {
      const response = await ManagerProfileAndSecurityApi.fetchProfile();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    staleTime: PROFILE_STALE_TIME_MS,
    gcTime: PROFILE_GC_TIME_MS,
  });
}
