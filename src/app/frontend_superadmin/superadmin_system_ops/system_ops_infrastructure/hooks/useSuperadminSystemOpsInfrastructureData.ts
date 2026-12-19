'use client';
// DATA FLOW: API -> useSuperadminSystemOpsInfrastructureData -> Infrastructure main view.
// RESPONSIBILITY: Owns actor/tenant-scoped Infrastructure query state for nodes, Redis telemetry, and tenant selection data.

import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api';
import { SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.query_keys';
import { sanitizeSuperadminInfrastructureMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/utils/SuperadminSystemOpsInfrastructureFeedback';

/**
 * @description Centralizes all Infrastructure server reads outside UI components with actor/tenant cache scoping.
 * @edge-case Propagates sanitized backend failure responses cleanly without silent mock fallbacks or SQL/5xx leaks.
 */
export function useSuperadminSystemOpsInfrastructureData(queryParams: Record<string, string>, includeTenants = false) {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  const normalizedParams = useMemo(() => queryParams, [queryParams]);

  const nodesQuery = useQuery({
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.scopedNodes(scope, normalizedParams),
    queryFn: async () => {
      const response = await infrastructureApi.fetchInfrastructureNodes(normalizedParams);
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Failed to load infrastructure nodes.'));
      }
      return response;
    },
  });

  const redisQuery = useQuery({
    enabled: false,
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.scopedRedis(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchRedisTelemetry();
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Failed to load Redis telemetry.'));
      }
      return response;
    },
  });

  const tenantsQuery = useQuery({
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Failed to load tenants.'));
      }
      return response;
    },
    enabled: includeTenants,
  });

  return { nodesQuery, redisQuery, tenantsQuery };
}
