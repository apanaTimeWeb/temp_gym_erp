'use client';
// DATA FLOW: Cache tenant API -> TanStack Query -> Flush Tenant modal.
// RESPONSIBILITY: Owns the tenant list used by the cache-flush selector; avoids unrelated node/Redis queries.

import { useQuery } from '@tanstack/react-query';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.api';
import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';

/** @description Loads the tenant identities required by the cache flush selector. */
export function useSuperadminSystemOpsCacheManagementTenants(isOpen: boolean) {
  return useQuery({
    queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.tenants,
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) throw new Error(response.message);
      return response;
    },
    enabled: isOpen,
  });
}
