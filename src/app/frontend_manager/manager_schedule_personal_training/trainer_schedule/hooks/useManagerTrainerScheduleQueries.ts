// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerTrainerScheduleApi } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.api';
import { ManagerTrainerScheduleQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.query_keys';

const SCHEDULE_STALE_TIME_MS = 60_000;
const SCHEDULE_GC_TIME_MS = 300_000;

/**
 * @description Loads the weekly trainer schedule and KPIs with tenant/user cache scoping and TanStack Query v5 caching options.
 * @dependencies Uses ManagerTrainerScheduleApi, ManagerTrainerScheduleQueryKeys, getUser, and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError when the API response is unsuccessful.
 */
export function useManagerTrainerScheduleQuery(filters: Record<string, string>) {
  const user = getUser();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }), [user?.tenantId, user?.id]);

  return useQuery({
    queryKey: ManagerTrainerScheduleQueryKeys.list(filters, scope),
    queryFn: async () => {
      const response = await ManagerTrainerScheduleApi.fetchSchedule(filters);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    staleTime: SCHEDULE_STALE_TIME_MS,
    gcTime: SCHEDULE_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

