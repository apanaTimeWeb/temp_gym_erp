'use client';
// DATA FLOW: API -> useSuperadminSystemOpsInfrastructureUptime -> SuperadminSystemOpsInfrastructureUptimeChart.
// RESPONSIBILITY: Owns actor/tenant-scoped TanStack Query access to historical Superadmin platform uptime points.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api';
import { SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.query_keys';
import { sanitizeSuperadminInfrastructureMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/utils/SuperadminSystemOpsInfrastructureFeedback';

/** Loads the historical uptime series used by SuperadminSystemOpsInfrastructureUptimeChart. */
export function useSuperadminSystemOpsInfrastructureUptime() {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  return useQuery({
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.scopedUptimeHistory(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchUptimeHistory();
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Failed to load uptime history.'));
      }
      return response;
    },
  });
}
