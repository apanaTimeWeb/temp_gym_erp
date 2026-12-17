'use client';
// DATA FLOW: Inputs enter useSuperadminSystemOpsInfrastructureData, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns Infrastructure query state for nodes, Redis telemetry, and tenant selection data.

import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api';
import { SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.query_keys';

/**
 * @description Centralizes all Infrastructure server reads outside UI components.
 * @dependencies Keeps server state in TanStack Query and delegates HTTP calls to module-owned infrastructure API.
 * @edge-case Propagates authoritative backend failure responses cleanly without silent mock fallbacks.
 */
export function useSuperadminSystemOpsInfrastructureData(queryParams: Record<string, string>, includeTenants = false) {
  const normalizedParams = useMemo(() => queryParams, [queryParams]);

  const nodesQuery = useQuery({
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.nodes(normalizedParams),
    queryFn: async () => {
      const response = await infrastructureApi.fetchInfrastructureNodes(normalizedParams);
      if (!response.success) throw new Error(response.message);
      return response;
    },
  });

  const redisQuery = useQuery({
    enabled: false,
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.redis,
    queryFn: async () => {
      const response = await infrastructureApi.fetchRedisTelemetry();
      if (!response.success) throw new Error(response.message);
      return response;
    },
  });

  const tenantsQuery = useQuery({
    queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.tenants,
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) throw new Error(response.message);
      return response;
    },
    enabled: includeTenants,
  });

  return { nodesQuery, redisQuery, tenantsQuery };
}
