// DATA FLOW: Schedule create/update/delete intent → dedicated mutation hook → ManagerTrainerScheduleApi → query invalidation → schedule UI.
'use client';

import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerTrainerScheduleApi } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.api';
import { ManagerTrainerScheduleQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.query_keys';
import type { CreateShiftDto } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule.types';
import { ManagerTrainerScheduleDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleDomainError';
import {
  showManagerTrainerScheduleErrorToast,
  showManagerTrainerScheduleSuccessToast,
} from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleErrorToast';

/**
 * @description Owns schedule create, update, and delete mutations with scoped cache invalidation and deterministic sonner toasts.
 * @dependencies Uses ManagerTrainerScheduleApi, ManagerTrainerScheduleQueryKeys, usePermissions, and module-local error/toast helpers.
 * @edge-case Throws ManagerTrainerScheduleDomainError on failed API envelopes so forms stay open and caches are never falsely invalidated.
 */
export function useManagerTrainerScheduleMutations() {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ManagerTrainerScheduleQueryKeys.scopedAll(scope) });

  const create = useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: CreateShiftDto; idempotencyKey: string }) => {
      const response = await ManagerTrainerScheduleApi.createShift(body, idempotencyKey);
      if (!response.success) {
        throw new ManagerTrainerScheduleDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    onSuccess: (response) => {
      showManagerTrainerScheduleSuccessToast(response.message, 'manager-schedule-shift-create');
      void invalidate();
    },
    onError: (error) => {
      showManagerTrainerScheduleErrorToast(error, 'manager-schedule-shift-create-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, body, idempotencyKey }: { id: string; body: CreateShiftDto; idempotencyKey: string }) => {
      const response = await ManagerTrainerScheduleApi.updateShift(id, body, idempotencyKey);
      if (!response.success) {
        throw new ManagerTrainerScheduleDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    onSuccess: (response) => {
      showManagerTrainerScheduleSuccessToast(response.message, 'manager-schedule-shift-update');
      void invalidate();
    },
    onError: (error) => {
      showManagerTrainerScheduleErrorToast(error, 'manager-schedule-shift-update-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const remove = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerTrainerScheduleApi.deleteShift(id, idempotencyKey);
      if (!response.success) {
        throw new ManagerTrainerScheduleDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    onSuccess: (response) => {
      showManagerTrainerScheduleSuccessToast(response.message, 'manager-schedule-shift-delete');
      void invalidate();
    },
    onError: (error) => {
      showManagerTrainerScheduleErrorToast(error, 'manager-schedule-shift-delete-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  return { create, update, remove };
}
