// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import {
  ManagerAttendanceTrackingQueryKeys,
  type AttendanceQueryTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.query_keys';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalDomainError';
import type { ManagerAttendanceTrackingPersonType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

const QUERY_GC_TIME_MS = 5 * 60 * 1000;

function getAttendanceTenantScope(): AttendanceQueryTenantScope {
  const user = getUser();
  return {
    tenantId: user?.tenantId ?? null,
    userId: user?.id ?? null,
  };
}

export function useAttendanceListQuery(params?: Record<string, string>) {
  const scope = getAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceRecords(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance records');
      return res.data;
    },
    placeholderData: keepPreviousData,
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useFetchStaff(params: Record<string, string>) {
  const scope = getAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.staff(params, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceStaff(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance staff');
      return res.data;
    },
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useTodayStatsQuery(range?: string) {
  const scope = getAttendanceTenantScope();
  return useQuery({
    queryKey: [...ManagerAttendanceTrackingQueryKeys.todayStats(scope), range],
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceStats(range);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance stats');
      return res.data;
    },
    placeholderData: keepPreviousData,
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useAttendanceHistoryQuery(userId: string, type: ManagerAttendanceTrackingPersonType, month: string) {
  const scope = getAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.history(userId, type, month, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceHistory(userId, type, month);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance history');
      return res.data;
    },
    enabled: Boolean(userId),
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useAttendanceYearHistoryQueries(
  userId: string,
  type: ManagerAttendanceTrackingPersonType,
  year: number,
  enabled: boolean,
) {
  const scope = getAttendanceTenantScope();
  const months = Array.from({ length: 12 }, (_, idx) => `${year}-${String(idx + 1).padStart(2, '0')}`);

  return useQueries({
    queries: months.map((monthStr) => ({
      queryKey: ManagerAttendanceTrackingQueryKeys.history(userId, type, monthStr, scope),
      queryFn: async () => {
        const res = await ManagerAttendanceTrackingApi.fetchAttendanceHistory(userId, type, monthStr);
        if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance history');
        return res.data ?? [];
      },
      enabled: Boolean(userId) && enabled,
      gcTime: QUERY_GC_TIME_MS,
    })),
  });
}

export function useActiveMembersQuery() {
  const scope = getAttendanceTenantScope();
  const params = { limit: '1000', status: 'active' };
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.members(params, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceMembers(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance members');
      return res.data;
    },
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useStaffQuery() {
  const scope = getAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.staff(undefined, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceStaff();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load attendance staff');
      return res.data;
    },
    gcTime: QUERY_GC_TIME_MS,
  });
}
