"use client";
// RESPONSIBILITY: TanStack Query hooks for the Trainer Leave Requests server state.
// DATA FLOW: TrainerScheduleApi → useQuery → components
import { useQuery } from '@tanstack/react-query';

import { TrainerScheduleApi } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/api/TrainerOperationsLeaveRequestsScheduleApi';
import { resolveLeaveRequestsQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsQueryScope';
import { TRAINER_SCHEDULE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleQueryKeys';

/** Fetches trainer availability and leave history scoped to the current trainer/tenant session. */
export function useTrainerScheduleQuery() {
  const scope = resolveLeaveRequestsQueryScope();
  return useQuery({
    queryKey: TRAINER_SCHEDULE_QUERY_KEYS.schedule(scope),
    queryFn: TrainerScheduleApi.fetchSchedule,
    staleTime: 5 * 60 * 1000,
  });
}
