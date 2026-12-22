// DATA FLOW: User intent → this module mutation hook → module API → scoped query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ManagerProfileAndSecurityApi } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.api';
import { ManagerProfileAndSecurityQueryKeys } from '@/app/frontend_manager/manager_dashboard/profile_and_security/api/manager_profile_and_security.query_keys';
import { useProfileAndSecurityTenantScope } from '@/app/frontend_manager/manager_dashboard/profile_and_security/hooks/useManagerProfileAndSecurityQueries';
import type {
  UpdateManagerPasswordPayload,
  UpdateManagerProfileAndSecurityPayload,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';
import { ManagerProfileAndSecurityDomainError } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';

/**
 * @description Coordinates profile and password mutations through ManagerProfileAndSecurityApi and reconciles scoped TanStack Query caches.
 */
export function useManagerProfileAndSecurityMutations() {
  const queryClient = useQueryClient();
  const scope = useProfileAndSecurityTenantScope();

  const profileMutation = useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: UpdateManagerProfileAndSecurityPayload;
      idempotencyKey: string;
    }) => {
      const response = await ManagerProfileAndSecurityApi.updateProfile(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerProfileAndSecurityDomainError(response.message);
      }
      return response;
    },
    onSuccess: (response) => {
      queryClient.setQueryData(ManagerProfileAndSecurityQueryKeys.current(scope), response);
      void queryClient.invalidateQueries({ queryKey: ManagerProfileAndSecurityQueryKeys.scopedAll(scope) });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: UpdateManagerPasswordPayload;
      idempotencyKey: string;
    }) => {
      const response = await ManagerProfileAndSecurityApi.updatePassword(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerProfileAndSecurityDomainError(response.message);
      }
      return response;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ManagerProfileAndSecurityQueryKeys.scopedAll(scope) });
    },
  });

  return { profileMutation, passwordMutation };
}
