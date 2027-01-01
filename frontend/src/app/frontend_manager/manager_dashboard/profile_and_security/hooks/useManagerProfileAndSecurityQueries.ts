// DATA FLOW: Verified server session scope → TanStack Query → ManagerProfileAndSecurityApi → profile UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerProfileAndSecurityApi } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import {
  ManagerProfileAndSecurityQueryKeys,
  type ProfileSecurityQueryTenantScope,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.query_keys';
import { ManagerProfileAndSecurityDomainError } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';

const PROFILE_STALE_TIME_MS = 120_000;
const PROFILE_GC_TIME_MS = 600_000;

/** Derives tenant/branch/user scope asynchronously from verified server session identity. */
export function useProfileAndSecurityTenantScope(): ProfileSecurityQueryTenantScope {
  const { user } = usePermissions();
  const branchId =
    user && 'branchId' in user && typeof user.branchId === 'string' ? user.branchId : null;
  return {
    tenantId: user?.tenantId ?? null,
    branchId,
    userId: user?.id ?? null,
  };
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped profile reads through ManagerProfileAndSecurityApi and TanStack Query.
 */
export function useManagerProfileAndSecurityQuery() {
  const scope = useProfileAndSecurityTenantScope();

  return useQuery({
    queryKey: ManagerProfileAndSecurityQueryKeys.current(scope),
    queryFn: async () => {
      const response = await ManagerProfileAndSecurityApi.fetchProfile();
      if (!response.success) {
        throw new ManagerProfileAndSecurityDomainError(response.message);
      }
      return response;
    },
    staleTime: PROFILE_STALE_TIME_MS,
    gcTime: PROFILE_GC_TIME_MS,
  });
}
