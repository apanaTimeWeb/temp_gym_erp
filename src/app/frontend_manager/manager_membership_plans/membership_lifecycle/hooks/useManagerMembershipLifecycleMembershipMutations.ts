// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiResponse } from '@/lib/api';

import { ManagerMembershipLifecycleValidationError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMutations';
import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';
import type { ManagerMembershipLifecycleActivatePayload, ManagerMembershipLifecycleRenewPayload, ManagerMembershipLifecycleFreezePayload } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_membership.types';
type ManagerMembershipLifecycleMembershipMutationInput<TPayload> = { payload: TPayload; idempotencyKey: string };

/**
 * @description Owns membership activation, renewal, and freeze mutations with explicit success verification.
 * @dependencies Uses feature-owned APIs, query keys, and ManagerMembershipLifecycleValidationError.
 * @edge-case Throws ManagerMembershipLifecycleValidationError on !res.success so failed requests preserve caller drafts and idempotency keys.
 */
export function useManagerMembershipLifecycleMembershipMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ManagerMembershipLifecycleQueryKeys.all });
  const requireSuccess = async <T,>(request: Promise<ApiResponse<T>>, fallbackMessage: string) => {
    const response = await request;
    if (!response.success) throw new ManagerMembershipLifecycleValidationError(response.message || fallbackMessage, response.validationErrors);
    return response;
  };

  const activateMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: ManagerMembershipLifecycleMembershipMutationInput<ManagerMembershipLifecycleActivatePayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.activateMembership(payload, idempotencyKey), 'Unable to activate membership'),
    onSuccess: invalidate,
  });
  const renewMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: ManagerMembershipLifecycleMembershipMutationInput<ManagerMembershipLifecycleRenewPayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.renewMembership(payload, idempotencyKey), 'Unable to renew membership'),
    onSuccess: invalidate,
  });
  const freezeMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: ManagerMembershipLifecycleMembershipMutationInput<ManagerMembershipLifecycleFreezePayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.freezeMembership(payload, idempotencyKey), 'Unable to freeze membership'),
    onSuccess: invalidate,
  });

  return { activateMutation, renewMutation, freezeMutation };
}
