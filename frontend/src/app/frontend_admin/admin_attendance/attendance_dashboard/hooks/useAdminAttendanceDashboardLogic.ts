"use client";
// RESPONSIBILITY: Coordinates Attendance URL/filter state and tenant-scoped server queries for records, summary, and trend.
// DATA FLOW: URL/Attendance store → typed query params → AdminAttendanceApi → Zod validation → TanStack Query → Attendance views.

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { AdminAttendanceApi } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api';
import { ATTENDANCE_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import { ADMIN_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardQueryKeys';
import { useAdminAttendanceDebounce } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardDebounce';
import { useAdminAttendanceDashboardUrlQuerySync } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardUrlQuerySync';
import { useAdminAttendanceStore } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/state/useAdminAttendanceDashboardStore';
import type { AdminAttendanceQueryParams } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardQueryTypes';
import type { AdminAttendanceStatusFilter, DateRangeFilter } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';
import { AdminAttendanceDashboardApiResponseError } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardApiResponse';
import { normalizeAdminAttendanceDashboardUrlPage } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardUrlPage';
import { usePermissions } from '@/lib/usePermissions';

const VALID_DATE_RANGES: ReadonlyArray<DateRangeFilter> = [
  'TODAY',
  'YESTERDAY',
  'THIS_WEEK',
  'THIS_MONTH',
  'LAST_MONTH',
  'THIS_YEAR',
  'CUSTOM',
];
const VALID_MEMBER_STATUSES: ReadonlyArray<AdminAttendanceStatusFilter> = ['ALL', 'PRESENT', 'ABSENT', 'LATE'];
const CIVIL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function resolveQueryErrorMessage(error: unknown, fallback: string): string {
  if (!error) return '';
  if (error instanceof AdminAttendanceDashboardApiResponseError && error.statusCode >= StatusCodes.BAD_REQUEST && error.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
    return error.message;
  }
  return fallback;
}

/** @description Coordinates Admin Attendance URL/filter state and tenant-scoped server queries. */
export function useAdminAttendanceLogic() {
  const t = useTranslations();
  const { user } = usePermissions();
  const { search, statusFilter, branchFilter, dateRange, startDate, endDate, currentPage, setCurrentPage } = useAdminAttendanceStore();

  useAdminAttendanceDashboardUrlQuerySync([
    { key: 'search', value: search, defaultValue: '', setValue: (v) => { if (typeof v === 'string') useAdminAttendanceStore.getState().setSearch(v); } },
    { key: 'status', value: statusFilter, defaultValue: 'ALL', setValue: (v) => { if (typeof v === 'string') { const u = v.toUpperCase() as AdminAttendanceStatusFilter; if (VALID_MEMBER_STATUSES.includes(u)) useAdminAttendanceStore.getState().setStatusFilter(u); } } },
    { key: 'branch', value: branchFilter, defaultValue: 'ALL', setValue: (v) => { if (typeof v === 'string') useAdminAttendanceStore.getState().setBranchFilter(v || 'ALL'); } },
    { key: 'range', value: dateRange, defaultValue: 'TODAY', setValue: (v) => { if (typeof v === 'string') { const u = v.toUpperCase() as DateRangeFilter; if (VALID_DATE_RANGES.includes(u)) useAdminAttendanceStore.getState().setDateRange(u); } } },
    { key: 'startDate', value: startDate, defaultValue: '', setValue: (v) => { if (typeof v === 'string') useAdminAttendanceStore.getState().setStartDate(v); } },
    { key: 'endDate', value: endDate, defaultValue: '', setValue: (v) => { if (typeof v === 'string') useAdminAttendanceStore.getState().setEndDate(v); } },
    { key: 'page', value: currentPage, defaultValue: 1, setValue: (v) => setCurrentPage(normalizeAdminAttendanceDashboardUrlPage(v)) },
  ]);

  const debouncedSearch = useAdminAttendanceDebounce(search, 300);
  const activeBranch = branchFilter !== 'ALL' ? branchFilter : undefined;
  const isCustomRange = dateRange === 'CUSTOM';
  const hasValidCustomBounds =
    !isCustomRange ||
    (CIVIL_DATE_REGEX.test(startDate) && CIVIL_DATE_REGEX.test(endDate) && startDate <= endDate);
  const customStart = isCustomRange && hasValidCustomBounds ? startDate : undefined;
  const customEnd = isCustomRange && hasValidCustomBounds ? endDate : undefined;
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: activeBranch ?? null, userId: user?.id }),
    [user?.tenantId, activeBranch, user?.id],
  );
  const params: AdminAttendanceQueryParams = {
    page: currentPage,
    limit: ATTENDANCE_ITEMS_PER_PAGE,
    branchId: activeBranch,
    search: debouncedSearch || undefined,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    dateRange,
    startDate: customStart,
    endDate: customEnd,
  };
  const summaryParams = { branchId: activeBranch, dateRange, startDate: customStart, endDate: customEnd } as const;

  const activeScopeKey = ADMIN_ATTENDANCE_QUERY_KEYS.scopedAll(tenantScope);
  const recordsQuery = useQuery({
    queryKey: ADMIN_ATTENDANCE_QUERY_KEYS.list(params, tenantScope),
    queryFn: () => AdminAttendanceApi.fetchAttendanceRecords(params),
    enabled: hasValidCustomBounds,
    // Never retain cached rows across tenant/branch/user scope switches.
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      if (!Array.isArray(prevKey)) return undefined;
      return activeScopeKey.every((segment, index) => prevKey[index] === segment) ? previousData : undefined;
    },
  });
  const summaryQuery = useQuery({ queryKey: ADMIN_ATTENDANCE_QUERY_KEYS.scopedKey(tenantScope, 'summary', summaryParams), queryFn: () => AdminAttendanceApi.fetchAttendanceSummary(summaryParams), enabled: hasValidCustomBounds });
  const trendQuery = useQuery({ queryKey: ADMIN_ATTENDANCE_QUERY_KEYS.scopedKey(tenantScope, 'trend', summaryParams), queryFn: () => AdminAttendanceApi.fetchAttendanceTrend(summaryParams), enabled: hasValidCustomBounds });

  const allFilteredCount = recordsQuery.data?.meta?.total ?? recordsQuery.data?.data?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(allFilteredCount / ATTENDANCE_ITEMS_PER_PAGE));

  // EFFECT: Clamp currentPage when upstream totalPages shrinks below active page selection.
  useEffect(() => {
    if (recordsQuery.status === 'success' && currentPage > totalPages) setCurrentPage(totalPages);
  }, [recordsQuery.status, currentPage, totalPages, setCurrentPage]);

  const retryRecords = recordsQuery.refetch;
  const retrySummary = summaryQuery.refetch;
  const retryTrend = trendQuery.refetch;
  const fallbackError = t('attendance.AdminRepair.loadFailed');
  const recordsError = resolveQueryErrorMessage(recordsQuery.error, fallbackError);
  const summaryError = resolveQueryErrorMessage(summaryQuery.error, fallbackError);
  const trendError = resolveQueryErrorMessage(trendQuery.error, fallbackError);

  return useMemo(() => ({
    records: recordsQuery.data?.data ?? [],
    allFilteredCount,
    summary: summaryQuery.data?.data ?? null,
    trend: trendQuery.data?.data ?? [],
    status: recordsQuery.status,
    error: recordsError,
    summaryStatus: summaryQuery.status,
    summaryError,
    trendStatus: trendQuery.status,
    trendError,
    retryRecords,
    retrySummary,
    retryTrend,
    currentPage,
    setCurrentPage,
    totalPages,
    loadAll: async () => { await Promise.all([retryRecords(), retrySummary(), retryTrend()]); },
    dateRange,
  }), [recordsQuery.data, recordsQuery.status, retryRecords, summaryQuery.data, summaryQuery.status, retrySummary, trendQuery.data, trendQuery.status, retryTrend, allFilteredCount, recordsError, summaryError, trendError, currentPage, setCurrentPage, totalPages, dateRange]);
}
