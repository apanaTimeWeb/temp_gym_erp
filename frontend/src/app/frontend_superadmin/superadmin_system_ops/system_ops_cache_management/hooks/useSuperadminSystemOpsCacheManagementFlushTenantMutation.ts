'use client';
import { useMemo } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/api/superadmin_system_ops_cache_management.query_keys';

import type { SuperadminInfrastructureFlushIntent } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_mutation.types';
import type { MutableRefObject } from 'react';

/** Coordinates confirmed tenant-cache flush mutations and scoped query invalidation. */
export function useSuperadminSystemOpsCacheManagementFlushTenantMutation(
  onFlush: (tenantIds: string[], idempotencyKey: string) => Promise<unknown>,
  selectedTenantIds: string[],
  idempotencyIntentRef: MutableRefObject<SuperadminInfrastructureFlushIntent | null>,
  confirmAction: () => Promise<boolean>,
  onSuccess: (completed: boolean) => void,
) {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );

  return useMutation({
    mutationFn: async () => {
      const confirmed = await confirmAction();
      if (!confirmed) return false;
      const intentIdentity = JSON.stringify([...selectedTenantIds].sort());
      if (idempotencyIntentRef.current?.identity !== intentIdentity) {
        idempotencyIntentRef.current = { identity: intentIdentity, idempotencyKey: crypto.randomUUID() };
      }
      await onFlush(selectedTenantIds, idempotencyIntentRef.current.idempotencyKey);
      return true;
    },
    onSuccess: async (completed) => {
      if (completed) {
        await queryClient.invalidateQueries({
          queryKey: SUPERADMIN_CACHE_MANAGEMENT_QUERY_KEYS.scopedAll(scope),
        });
      }
      onSuccess(completed);
    },
  });
}
