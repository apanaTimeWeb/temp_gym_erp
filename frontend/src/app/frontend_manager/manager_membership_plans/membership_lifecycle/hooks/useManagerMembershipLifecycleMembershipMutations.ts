// DATA FLOW: User intent → lifecycle mutation hooks → module API → scoped query invalidation → UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ApiResponse } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';
import { ManagerMembershipLifecycleValidationError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMutations';
import type {
  ManagerMembershipLifecycleActivatePayload,
  ManagerMembershipLifecycleCancelPayload,
  ManagerMembershipLifecycleFreezePayload,
  ManagerMembershipLifecycleRenewPayload,
  ManagerMembershipLifecycleTransferPayload,
  ManagerMembershipLifecycleUnfreezePayload,
} from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_membership.types';

type MembershipMutationInput<TPayload> = { payload: TPayload; idempotencyKey: string };

/** Owns membership activation, renewal, and freeze mutations with tenant-scoped cache invalidation. */
export function useManagerMembershipLifecycleMembershipMutations() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const fallback = t('ERROR_MUTATION_FALLBACK');
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ManagerMembershipLifecycleQueryKeys.scopedAll(scope) });
  const requireSuccess = async <T,>(request: Promise<ApiResponse<T>>) => {
    const response = await request;
    if (!response.success) {
      throw new ManagerMembershipLifecycleValidationError(response.message || fallback, response.validationErrors, {
        statusCode: response.statusCode,
        errorCode: response.errorCode,
      });
    }
    return response;
  };

  const activateMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: MembershipMutationInput<ManagerMembershipLifecycleActivatePayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.activateMembership(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const renewMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: MembershipMutationInput<ManagerMembershipLifecycleRenewPayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.renewMembership(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const freezeMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: MembershipMutationInput<ManagerMembershipLifecycleFreezePayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.freezeMembership(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const unfreezeMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: MembershipMutationInput<ManagerMembershipLifecycleUnfreezePayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.unfreezeMembership(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const cancelMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: MembershipMutationInput<ManagerMembershipLifecycleCancelPayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.cancelMembership(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const transferMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: MembershipMutationInput<ManagerMembershipLifecycleTransferPayload>) =>
      requireSuccess(ManagerMembershipLifecycleApi.transferMembershipBranch(payload, idempotencyKey)),
    onSuccess: invalidate,
  });

  return { activateMutation, renewMutation, freezeMutation, unfreezeMutation, cancelMutation, transferMutation };
}
