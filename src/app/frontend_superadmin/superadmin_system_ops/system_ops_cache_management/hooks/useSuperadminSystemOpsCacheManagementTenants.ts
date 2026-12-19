'use client';
// DATA FLOW: Cache tenant API -> TanStack Query -> Flush Tenant modal.
// RESPONSIBILITY: Owns the actor/tenant-scoped tenant list used by the cache-flush selector.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.api';
import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';
import { sanitizeSuperadminCacheManagementMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/utils/SuperadminSystemOpsCacheManagementFeedback';

/** @description Loads the tenant identities required by the cache flush selector. */
export function useSuperadminSystemOpsCacheManagementTenants(isOpen: boolean) {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  return useQuery({
    queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) {
        throw new Error(sanitizeSuperadminCacheManagementMessage(response.message, response.statusCode, 'Failed to load tenants.'));
      }
      return response;
    },
    enabled: isOpen,
  });
}
