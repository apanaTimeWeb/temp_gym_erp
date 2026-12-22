// DATA FLOW: Plan-change submit → mutation hook → ManagerMembershipLifecycleApi → scoped query invalidation → plans UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ApiResponse, ValidationErrorItem } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';
import type { ManagerMembershipLifecycleChangeRequestPayload } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle_change_request.types';
import type { Plan } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/types/manager_membership_lifecycle.types';
import { ManagerMembershipLifecycleDomainError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleDomainError';

/** Domain error preserving optional backend 400 validationErrors for field-level form mapping. */
export class ManagerMembershipLifecycleValidationError extends ManagerMembershipLifecycleDomainError {
  constructor(
    message: string,
    validationErrors?: ValidationErrorItem[],
    meta?: { statusCode?: number; errorCode?: string },
  ) {
    super(message, { validationErrors, statusCode: meta?.statusCode, errorCode: meta?.errorCode });
    this.name = 'ManagerMembershipLifecycleValidationError';
  }
}

/** Coordinates plan CRUD and change-request mutations with tenant-scoped cache invalidation. */
export function useManagerMembershipLifecycleMutations() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const fallback = t('ERROR_MUTATION_FALLBACK');
  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ManagerMembershipLifecycleQueryKeys.scopedAll(scope) });
  };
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
  const createChangeRequest = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: ManagerMembershipLifecycleChangeRequestPayload; idempotencyKey: string }) =>
      requireSuccess(ManagerMembershipLifecycleApi.createChangeRequest(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const createPlan = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: Partial<Plan>; idempotencyKey: string }) =>
      requireSuccess(ManagerMembershipLifecycleApi.createPlan(payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const updatePlan = useMutation({
    mutationFn: ({ id, payload, idempotencyKey }: { id: string; payload: Partial<Plan>; idempotencyKey: string }) =>
      requireSuccess(ManagerMembershipLifecycleApi.updatePlan(id, payload, idempotencyKey)),
    onSuccess: invalidate,
  });
  const deletePlan = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      requireSuccess(ManagerMembershipLifecycleApi.deletePlan(id, idempotencyKey)),
    onSuccess: invalidate,
  });
  return { createChangeRequest, createPlan, updatePlan, deletePlan };
}
