// DATA FLOW: Schedule create/update/delete intent → dedicated mutation hook → ManagerTrainerScheduleApi → query invalidation → schedule UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';
import { ManagerTrainerScheduleApi } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.api';
import { ManagerTrainerScheduleQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.query_keys';
import type { CreateShiftDto } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule.types';

/**
 * @description Owns schedule create, update, and delete mutations and invalidates authoritative schedule server state after successful responses.
 * @dependencies Uses ManagerTrainerScheduleApi, ManagerTrainerScheduleQueryKeys, ManagerInfrastructureDomainError, toast helpers, and caller-provided idempotency keys.
 * @edge-case Throws ManagerInfrastructureDomainError on failed API envelopes so mutations never close forms or invalidate caches on error.
 */
export function useManagerTrainerScheduleMutations() {
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ManagerTrainerScheduleQueryKeys.scopedAll(scope) });

  const create = useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: CreateShiftDto; idempotencyKey: string }) => {
      const response = await ManagerTrainerScheduleApi.createShift(body, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response;
    },
    onSuccess: (response) => {
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-schedule-shift-create');
      void invalidate();
    },
    onError: (error) => ManagerInfrastructureShowErrorToast(error, 'manager-schedule-shift-create-error'),
  });

  const update = useMutation({
    mutationFn: async ({ id, body, idempotencyKey }: { id: string; body: CreateShiftDto; idempotencyKey: string }) => {
      const response = await ManagerTrainerScheduleApi.updateShift(id, body, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response;
    },
    onSuccess: (response) => {
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-schedule-shift-update');
      void invalidate();
    },
    onError: (error) => ManagerInfrastructureShowErrorToast(error, 'manager-schedule-shift-update-error'),
  });

  const remove = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerTrainerScheduleApi.deleteShift(id, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response;
    },
    onSuccess: (response) => {
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-schedule-shift-delete');
      void invalidate();
    },
    onError: (error) => ManagerInfrastructureShowErrorToast(error, 'manager-schedule-shift-delete-error'),
  });

  return { create, update, remove };
}
