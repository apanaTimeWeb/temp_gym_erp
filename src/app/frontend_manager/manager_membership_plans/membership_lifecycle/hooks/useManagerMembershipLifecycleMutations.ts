// DATA FLOW: Plan-change submit → mutation hook → ManagerMembershipLifecycleApi → TanStack Query invalidation → plans UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiResponse, ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';
import type { ManagerMembershipLifecycleChangeRequestPayload } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_change_request.types';
import type { Plan } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle.types';

/** Domain error preserving optional backend 400 validationErrors for field-level form mapping. */
export class ManagerMembershipLifecycleValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(message: string, validationErrors?: ValidationErrorItem[]) {
    super(message);
    this.name = 'ManagerMembershipLifecycleValidationError';
    this.validationErrors = validationErrors;
  }
}

export function useManagerMembershipLifecycleMutations() {
  const queryClient = useQueryClient();
  const invalidate = async () => { await queryClient.invalidateQueries({ queryKey: ManagerMembershipLifecycleQueryKeys.all }); };
  const requireSuccess = async <T,>(request: Promise<ApiResponse<T>>) => {
    const response = await request;
    if (!response.success) {
      throw new ManagerMembershipLifecycleValidationError(response.message || 'Membership request failed', response.validationErrors);
    }
    return response;
  };
  const createChangeRequest = useMutation({ mutationFn: ({ payload, idempotencyKey }: { payload: ManagerMembershipLifecycleChangeRequestPayload; idempotencyKey: string }) => requireSuccess(ManagerMembershipLifecycleApi.createChangeRequest(payload, idempotencyKey)), onSuccess: invalidate });
  const createPlan = useMutation({ mutationFn: ({ payload, idempotencyKey }: { payload: Partial<Plan>; idempotencyKey: string }) => requireSuccess(ManagerMembershipLifecycleApi.createPlan(payload, idempotencyKey)), onSuccess: invalidate });
  const updatePlan = useMutation({ mutationFn: ({ id, payload, idempotencyKey }: { id: string; payload: Partial<Plan>; idempotencyKey: string }) => requireSuccess(ManagerMembershipLifecycleApi.updatePlan(id, payload, idempotencyKey)), onSuccess: invalidate });
  const deletePlan = useMutation({ mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => requireSuccess(ManagerMembershipLifecycleApi.deletePlan(id, idempotencyKey)), onSuccess: invalidate });
  return { createChangeRequest, createPlan, updatePlan, deletePlan };
}
