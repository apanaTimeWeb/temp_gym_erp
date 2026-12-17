'use client';
// DATA FLOW: Inputs enter useSuperadminSystemOpsCacheManagementData, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Owns Infrastructure query state for Redis telemetry and tenant selection data.

import { useQuery } from '@tanstack/react-query';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.api';
import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';

/**
 * @description Centralizes Redis cache telemetry and tenant selection server reads outside UI components.
 * @dependencies Keeps server state in TanStack Query and delegates HTTP calls to module-owned infrastructure API.
 * @edge-case Propagates authoritative backend failure responses cleanly without silent mock fallbacks.
 */
export function useSuperadminSystemOpsCacheManagementData(_queryParams: Record<string, string>, includeTenants = false) {
  const redisQuery = useQuery({
    queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.redis,
    queryFn: async () => {
      const response = await infrastructureApi.fetchRedisTelemetry();
      if (!response.success) throw new Error(response.message);
      return response;
    },
  });

  const tenantsQuery = useQuery({
    queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.tenants,
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) throw new Error(response.message);
      return response;
    },
    enabled: includeTenants,
  });

  return { redisQuery, tenantsQuery };
}
