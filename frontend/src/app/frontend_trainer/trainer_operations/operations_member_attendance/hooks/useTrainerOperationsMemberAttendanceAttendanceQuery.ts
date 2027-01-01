"use client";
// RESPONSIBILITY: Owns TanStack Query access for Attendance server state and explicitly propagates every URL filter to the API.
// DATA FLOW: Attendance URL state → useTrainerAttendanceRecordsQuery params → attendanceApi → TanStack Query → UI
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import {
  fetchAllTrainerAttendanceRecords,
  fetchTrainerAttendanceRecords,
  fetchTrainerAttendanceStats,
  fetchTrainerAttendanceMembersBasic,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/api/TrainerOperationsMemberAttendanceAttendanceApi';
import { TRAINER_ATTENDANCE_HISTORY_PAGE_SIZE } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceConstants';
import { TRAINER_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceQueryKeys';
import { useMemberAttendanceQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceQueryScope';
import { useTrainerInfrastructureDebounce } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureDebounce';
import type { TrainerAttendanceFetchParams, TrainerAttendanceRecordsQueryParams } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceInteractionTypes';

export function useTrainerAttendanceRecordsQuery({ tab, search, filterDate, currentPage, sortBy, sortDirection }: TrainerAttendanceRecordsQueryParams) {
  const { user } = usePermissions();
  const scope = useMemberAttendanceQueryScope();
  const debouncedSearch = useTrainerInfrastructureDebounce(search, 300);
  const params: TrainerAttendanceFetchParams = {
    page: currentPage,
    limit: TRAINER_ATTENDANCE_HISTORY_PAGE_SIZE,
    type: tab === 'MEMBERS' ? 'MEMBER' : 'STAFF',
    search: debouncedSearch || undefined,
    date: filterDate !== 'ALL_TIME' ? filterDate : undefined,
    staffId: tab === 'MY_ATTENDANCE' && user?.id != null ? String(user.id) : undefined,
    sortBy,
    sortDirection,
  };

  return useQuery({
    queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.records(params, scope),
    queryFn: async () => {
      if (tab === 'MY_ATTENDANCE' && user?.id == null) {
        throw new Error('Authenticated trainer identity is unavailable.');
      }
      return fetchTrainerAttendanceRecords(params);
    },
    staleTime: 2 * 60 * 1000,
  });
}

/** Loads the complete attendance history for the authenticated trainer, independently of pagination and filters. */
export function useTrainerAttendanceMyHistoryQuery(enabled: boolean) {
  const { user } = usePermissions();
  const scope = useMemberAttendanceQueryScope();
  const staffId = user?.id == null ? '' : String(user.id);

  return useQuery({
    queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.myHistory(staffId || 'missing-trainer-identity', scope),
    queryFn: () => {
      if (!staffId) throw new Error('Authenticated trainer identity is unavailable.');
      return fetchAllTrainerAttendanceRecords({ type: 'STAFF', staffId });
    },
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useTrainerAttendanceStatsQuery(date?: string) {
  const scope = useMemberAttendanceQueryScope();
  const baseKey = TRAINER_ATTENDANCE_QUERY_KEYS.stats(scope);
  return useQuery({
    queryKey: date ? [...baseKey, date] : baseKey,
    queryFn: () => fetchTrainerAttendanceStats(date),
    staleTime: 5 * 60 * 1000,
  });
}

export function useTrainerAttendanceMembersQuery() {
  const scope = useMemberAttendanceQueryScope();
  return useQuery({
    queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.members(scope),
    queryFn: fetchTrainerAttendanceMembersBasic,
    staleTime: 60 * 60 * 1000,
  });
}
