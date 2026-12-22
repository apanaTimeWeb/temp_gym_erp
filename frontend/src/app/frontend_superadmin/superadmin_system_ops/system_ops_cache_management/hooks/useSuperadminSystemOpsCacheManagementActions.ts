'use client';
// DATA FLOW: Inputs -> useSuperadminSystemOpsCacheManagementActions -> scoped Query reconciliation.
// RESPONSIBILITY: Owns Cache Management flush mutations and scoped Query reconciliation.
import { useMemo } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.api';
import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';
import { sanitizeSuperadminCacheManagementMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/utils/SuperadminSystemOpsCacheManagementFeedback';

import type { SuperadminInfrastructureTenantFlushInput } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_mutation.types';

/** Provides feature-owned global/tenant cache flush actions with scoped invalidation. */
export function useSuperadminSystemOpsCacheManagementActions() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  const reconcile = () =>
    Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedAll(scope) }),
    ]);

  const globalFlush = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const response = await infrastructureApi.flushGlobalCache(idempotencyKey);
      if (!response.success) {
        throw new Error(sanitizeSuperadminCacheManagementMessage(response.message, response.statusCode, 'Global cache flush failed.'));
      }
      return response;
    },
    onSuccess: async () => { await reconcile(); },
  });

  const tenantFlush = useMutation({
    mutationFn: async ({ tenantIds, idempotencyKey }: SuperadminInfrastructureTenantFlushInput) => {
      const response = await infrastructureApi.flushTenantCache(tenantIds, idempotencyKey);
      if (!response.success) {
        throw new Error(sanitizeSuperadminCacheManagementMessage(response.message, response.statusCode, 'Tenant cache flush failed.'));
      }
      return response;
    },
    onSuccess: async () => { await reconcile(); },
  });

  return {
    flushGlobalCache: globalFlush.mutateAsync,
    isFlushingGlobal: globalFlush.isPending,
    flushTenantCache: tenantFlush.mutateAsync,
    isFlushingTenant: tenantFlush.isPending,
  };
}
