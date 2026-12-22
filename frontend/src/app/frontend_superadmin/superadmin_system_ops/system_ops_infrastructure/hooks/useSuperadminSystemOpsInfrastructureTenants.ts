'use client';
// DATA FLOW: Infrastructure tenant API -> TanStack Query -> Flush Tenant modal.
// RESPONSIBILITY: Owns the actor/tenant-scoped tenant list used only by the cache-flush selector.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api';
import { SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.query_keys';
import { sanitizeSuperadminInfrastructureMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/utils/SuperadminSystemOpsInfrastructureFeedback';

/** Loads the tenant identities required by the Infrastructure cache flush selector. */
export function useSuperadminSystemOpsInfrastructureTenants(isOpen: boolean) {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  return useQuery({
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Failed to load tenants.'));
      }
      return response;
    },
    enabled: isOpen,
  });
}
