// DATA FLOW: Verified session identity + URL/filter params → TanStack Query v5 hooks → Attendance UI components.
'use client';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import {
  ManagerAttendanceTrackingQueryKeys,
  type AttendanceQueryTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.query_keys';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalDomainError';
import type { ManagerAttendanceTrackingPersonType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

const QUERY_GC_TIME_MS = 5 * 60 * 1000;

/**
 * @description Derives the active tenant/user query scope from the verified server session hook (never synchronous null getUser()).
 * @dependencies Uses @/lib/usePermissions (async server-validated session identity).
 * @edge-case Falls back to null/anon scope keys during unauthenticated test harnesses without exposing another user's cached slice.
 */
export function useAttendanceTenantScope(): AttendanceQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

export function useAttendanceListQuery(params?: Record<string, string>) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceRecords(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res.data;
    },
    placeholderData: keepPreviousData,
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useFetchStaff(params: Record<string, string>) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.staff(params, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceStaff(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res.data;
    },
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useTodayStatsQuery(range?: string) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.todayStats(scope, range),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceStats(range);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res.data;
    },
    placeholderData: keepPreviousData,
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useAttendanceHistoryQuery(userId: string, type: ManagerAttendanceTrackingPersonType, month: string) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.history(userId, type, month, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceHistory(userId, type, month);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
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
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  const months = Array.from({ length: 12 }, (_, idx) => `${year}-${String(idx + 1).padStart(2, '0')}`);

  return useQueries({
    queries: months.map((monthStr) => ({
      queryKey: ManagerAttendanceTrackingQueryKeys.history(userId, type, monthStr, scope),
      queryFn: async () => {
        const res = await ManagerAttendanceTrackingApi.fetchAttendanceHistory(userId, type, monthStr);
        if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
        return res.data ?? [];
      },
      enabled: Boolean(userId) && enabled,
      gcTime: QUERY_GC_TIME_MS,
    })),
  });
}

export function useActiveMembersQuery() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  const params = { limit: '100', status: 'active' };
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.members(params, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceMembers(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res.data;
    },
    gcTime: QUERY_GC_TIME_MS,
  });
}

export function useStaffQuery() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const scope = useAttendanceTenantScope();
  return useQuery({
    queryKey: ManagerAttendanceTrackingQueryKeys.staff(undefined, scope),
    queryFn: async () => {
      const res = await ManagerAttendanceTrackingApi.fetchAttendanceStaff();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res.data;
    },
    gcTime: QUERY_GC_TIME_MS,
  });
}
