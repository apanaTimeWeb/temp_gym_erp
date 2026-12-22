// DATA FLOW: Module API → TanStack Query v5 scoped by tenant/branch/user → consuming schedule UI.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerTrainerScheduleApi } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.api';
import {
  isSameScheduleScope,
  ManagerTrainerScheduleQueryKeys,
} from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.query_keys';
import { ManagerTrainerScheduleDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleDomainError';

const SCHEDULE_STALE_TIME_MS = 60_000;
const SCHEDULE_GC_TIME_MS = 300_000;

/**
 * @description Loads weekly trainer schedule and KPIs with tenant/branch/user cache scoping and guarded placeholderData retention.
 * @dependencies Uses ManagerTrainerScheduleApi, ManagerTrainerScheduleQueryKeys, usePermissions, and local domain error.
 * @edge-case Never retains placeholderData across different tenant, branch, or user scopes.
 */
export function useManagerTrainerScheduleQuery(filters: Record<string, string>) {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);

  return useQuery({
    queryKey: ManagerTrainerScheduleQueryKeys.list(filters, scope),
    queryFn: async () => {
      const response = await ManagerTrainerScheduleApi.fetchSchedule(filters);
      if (!response.success) {
        throw new ManagerTrainerScheduleDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    staleTime: SCHEDULE_STALE_TIME_MS,
    gcTime: SCHEDULE_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      if (!Array.isArray(prevKey) || prevKey.length < 4) return undefined;
      const prevScope = {
        tenantId: typeof prevKey[1] === 'string' ? prevKey[1] : null,
        branchId: typeof prevKey[2] === 'string' ? prevKey[2] : null,
        userId: typeof prevKey[3] === 'string' ? prevKey[3] : null,
      };
      return isSameScheduleScope(prevScope, scope) ? previousData : undefined;
    },
  });
}
