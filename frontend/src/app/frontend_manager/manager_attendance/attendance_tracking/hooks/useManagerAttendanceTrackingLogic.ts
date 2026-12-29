// DATA FLOW: URL search params + UI store → TanStack Query v5 hooks → Attendance UI state & safe CSV export.
'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import { useTranslations } from 'next-intl';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/ManagerAttendanceTrackingLocalPaginationDefaults';
import { ATTENDANCE_TABS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_shared.constants';
import { useManagerAttendanceTrackingMutations } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingMutations';
import {
  useAttendanceListQuery,
  useTodayStatsQuery,
  useActiveMembersQuery,
  useStaffQuery,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQueries';
import { useManagerAttendanceTrackingUiStore } from '@/app/frontend_manager/manager_attendance/attendance_tracking/state/useManagerAttendanceTrackingUiStore';
import { resolveManagerAttendanceTrackingPresetDates } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingDateRange';
import { exportManagerAttendanceTrackingCsv } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingExportCsv';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalGetErrorMessage';
import type { AttendanceTab, ManagerAttendanceTrackingViewModel } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

export interface ManagerAttendanceTrackingExtendedViewModel extends ManagerAttendanceTrackingViewModel {
  isFetching: boolean;
  lookupError: boolean;
}

export function useManagerAttendanceTrackingLogic(): ManagerAttendanceTrackingExtendedViewModel {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ui = useManagerAttendanceTrackingUiStore();

  const rawPage = Number(searchParams.get('page') || '1');
  const currentPage = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const search = searchParams.get('search') || '';
  const dateFilter = searchParams.get('date') || '';
  const range = searchParams.get('range') || 'this_month';
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const statusFilter = searchParams.get('status') || '';
  const tabParam = searchParams.get('tab') as AttendanceTab | null;
  const tab: AttendanceTab = tabParam && ATTENDANCE_TABS.includes(tabParam) ? tabParam : ATTENDANCE_TABS[0];

  const setUrlParam = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    if (key !== 'page') params.set('page', '1');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const setSearch = useCallback((value: string) => setUrlParam('search', value || null), [setUrlParam]);
  const setDateFilter = useCallback((value: string) => setUrlParam('date', value || null), [setUrlParam]);
  const setStatusFilter = useCallback((value: string) => setUrlParam('status', value || null), [setUrlParam]);
  const setCurrentPage = useCallback((value: number) => setUrlParam('page', String(Math.max(1, value))), [setUrlParam]);
  const setTab = useCallback((value: AttendanceTab) => setUrlParam('tab', value), [setUrlParam]);

  const setRange = useCallback((value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set('range', value);
    else params.delete('range');
    const resolved = resolveManagerAttendanceTrackingPresetDates(value);
    if (resolved.startDate) params.set('startDate', resolved.startDate);
    if (resolved.endDate) params.set('endDate', resolved.endDate);
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const params = useMemo(() => {
    const next: Record<string, string> = { page: String(currentPage), limit: String(MANAGER_ITEMS_PER_PAGE) };
    if (search) next.search = search;
    if (dateFilter) {
      next.date = dateFilter;
    } else {
      if (range) next.range = range;
      if (startDate) next.startDate = startDate;
      if (endDate) next.endDate = endDate;
    }
    if (statusFilter) next.status = statusFilter;
    if (tab !== 'Daily Attendance Report') next.type = tab === 'Member Attendance' ? 'MEMBER' : 'STAFF';
    return next;
  }, [currentPage, dateFilter, search, endDate, range, startDate, statusFilter, tab]);

  const { data: listData, isPending: listLoading, isFetching: listFetching, isError: listError, error: listErrorValue, refetch } = useAttendanceListQuery(params);
  const { data: statsData, isPending: statsLoading, isFetching: statsFetching, isError: statsError, error: statsErrorValue, refetch: refetchStats } = useTodayStatsQuery(range);
  const { data: membersData, isError: membersError } = useActiveMembersQuery();
  const { data: staffData, isError: staffError } = useStaffQuery();

  const members = useMemo(() => membersData?.members || [], [membersData]);
  const staff = useMemo(() => staffData?.staff || [], [staffData]);
  const records = useMemo(() => listData?.attendances || [], [listData?.attendances]);
  const totalRecords = listData?.total || 0;
  const todayStats = statsData || { totalCheckIns: 0, memberCheckIns: 0, staffCheckIns: 0 };
  const isError = listError || statsError;
  const queryError = [listErrorValue, statsErrorValue].find(Boolean);
  const errorMessage = queryError ? ManagerInfrastructureGetErrorMessage(queryError, t('TEXT_GENERIC_ERROR')) : '';

  const { markAttendance, checkOutAttendance, checkingOutId } = useManagerAttendanceTrackingMutations(
    ui.setSaving, ui.setShowModal, ui.setForm, ui.showToast,
  );
  const exportAttendance = useCallback(() => { exportManagerAttendanceTrackingCsv(records, t); }, [records, t]);

  return {
    records, totalRecords, todayStats, members, staff,
    isPending: listLoading || statsLoading,
    isFetching: listFetching || statsFetching,
    isError, lookupError: membersError || staffError, errorMessage,
    saving: ui.saving, toast: ui.toast,
    tab, setTab, search, setSearch, dateFilter, setDateFilter, range, setRange, statusFilter, setStatusFilter,
    currentPage, setCurrentPage,
    showModal: ui.showModal, setShowModal: ui.setShowModal,
    calendarUser: ui.calendarUser, setCalendarUser: ui.setCalendarUser,
    form: ui.form, setForm: ui.setForm, showToast: ui.showToast, hideToast: ui.hideToast,
    loadAll: async () => { await Promise.all([refetch(), refetchStats()]); },
    markAttendance, checkOutAttendance, checkingOutId, exportAttendance,
  };
}
