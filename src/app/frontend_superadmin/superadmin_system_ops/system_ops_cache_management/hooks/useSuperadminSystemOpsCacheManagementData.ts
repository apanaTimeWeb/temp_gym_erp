'use client';
// DATA FLOW: API -> useSuperadminSystemOpsCacheManagementData -> Cache Management UI.
// RESPONSIBILITY: Owns actor/tenant-scoped query state for Redis telemetry and tenant selection data.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.api';
import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';
import { sanitizeSuperadminCacheManagementMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/utils/SuperadminSystemOpsCacheManagementFeedback';

/** Centralizes Redis cache telemetry and tenant selection server reads with scoped keys and sanitized errors. */
export function useSuperadminSystemOpsCacheManagementData(_queryParams: Record<string, string>, includeTenants = false) {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );

  const redisQuery = useQuery({
    queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedRedis(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchRedisTelemetry();
      if (!response.success) {
        throw new Error(sanitizeSuperadminCacheManagementMessage(response.message, response.statusCode, 'Failed to load Redis telemetry.'));
      }
      return response;
    },
  });

  const tenantsQuery = useQuery({
    queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await infrastructureApi.fetchTenants();
      if (!response.success) {
        throw new Error(sanitizeSuperadminCacheManagementMessage(response.message, response.statusCode, 'Failed to load tenants.'));
      }
      return response;
    },
    enabled: includeTenants,
  });

  return { redisQuery, tenantsQuery };
}
