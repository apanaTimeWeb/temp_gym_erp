'use client';
// DATA FLOW: Inputs -> useSuperadminSystemOpsInfrastructureActions -> scoped Infrastructure Query reconciliation.
// RESPONSIBILITY: Owns Infrastructure cache-flush mutations and scoped Query reconciliation.
import { useMemo } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api';
import { SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.query_keys';
import { sanitizeSuperadminInfrastructureMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/utils/SuperadminSystemOpsInfrastructureFeedback';

import type { SuperadminInfrastructureTenantFlushInput } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/types/superadmin_system_ops_infrastructure_mutation.types';

/** Provides feature-owned global/tenant cache flush actions with scoped cache invalidation. */
export function useSuperadminSystemOpsInfrastructureActions() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  const reconcile = () =>
    Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: SUPERADMIN_INFRASTRUCTURE_QUERY_KEYS.scopedAll(scope) }),
    ]);

  const globalFlush = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const response = await infrastructureApi.flushGlobalCache(idempotencyKey);
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Global cache flush failed.'));
      }
      return response;
    },
    onSuccess: async () => { await reconcile(); },
  });

  const tenantFlush = useMutation({
    mutationFn: async ({ tenantIds, idempotencyKey }: SuperadminInfrastructureTenantFlushInput) => {
      const response = await infrastructureApi.flushTenantCache(tenantIds, idempotencyKey);
      if (!response.success) {
        throw new Error(sanitizeSuperadminInfrastructureMessage(response.message, response.statusCode, 'Tenant cache flush failed.'));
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
