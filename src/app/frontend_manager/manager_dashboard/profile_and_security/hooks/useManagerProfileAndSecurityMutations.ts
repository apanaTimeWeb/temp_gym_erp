// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerProfileAndSecurityApi } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import { ManagerProfileAndSecurityQueryKeys } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.query_keys';
import type { UpdateManagerPasswordPayload, UpdateManagerProfileAndSecurityPayload } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';

/**
 * @description Coordinates profile and password mutations through ManagerProfileAndSecurityApi and reconciles tenant-scoped TanStack Query caches.
 * @dependencies Uses ManagerProfileAndSecurityApi, ManagerProfileAndSecurityQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Reuses caller-provided Idempotency-Key for safe retries and throws ManagerInfrastructureDomainError when !response.success.
 */
export function useManagerProfileAndSecurityMutations() {
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const profileMutation = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: UpdateManagerProfileAndSecurityPayload; idempotencyKey: string }) => {
      const response = await ManagerProfileAndSecurityApi.updateProfile(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(ManagerProfileAndSecurityQueryKeys.current(scope), response);
      void queryClient.invalidateQueries({ queryKey: ManagerProfileAndSecurityQueryKeys.all });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: UpdateManagerPasswordPayload; idempotencyKey: string }) => {
      const response = await ManagerProfileAndSecurityApi.updatePassword(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ManagerProfileAndSecurityQueryKeys.all });
    },
  });

  return { profileMutation, passwordMutation };
}
