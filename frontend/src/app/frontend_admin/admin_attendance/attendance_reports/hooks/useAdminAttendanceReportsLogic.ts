"use client";
// RESPONSIBILITY: Coordinates tenant-scoped attendance report query and contract-gated export for this leaf.
// DATA FLOW: URL range + branch filter → AdminAttendanceReportsApi → Zod validation → TanStack Query → report views.

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { AdminAttendanceReportsApi } from '@/app/frontend_admin/admin_attendance/attendance_reports/api/admin_attendance_reports_api';
import { ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS } from '@/app/frontend_admin/admin_attendance/attendance_reports/constants/AdminAttendanceReportsQueryKeys';
import { useAdminAttendanceReportsMutations } from '@/app/frontend_admin/admin_attendance/attendance_reports/hooks/useAdminAttendanceReportsMutations';
import { useAdminAttendanceReportsStore } from '@/app/frontend_admin/admin_attendance/attendance_reports/state/useAdminAttendanceReportsStore';
import type {
  AdminAttendanceReportsExportFormat,
  AttendanceReportData,
  ReportDateRange,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsTypes';
import { AdminAttendanceReportsAnalyticsApiResponseError } from '@/app/frontend_admin/admin_attendance/attendance_reports/utils/AdminAttendanceReportsApiResponse';
import {
  getAdminAttendanceReportsPresetDateRange,
  isValidAdminAttendanceReportsDateRange,
  isWithinAdminAttendanceReportsMaxSpan,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/utils/AdminAttendanceReportsDateRangeUtils';
import { usePermissions } from '@/lib/usePermissions';

const DATE_RANGES: readonly ReportDateRange[] = ['this_month', 'last_month', 'last_3_months', 'last_6_months', 'this_year', 'custom'];

function resolveReportQueryError(error: unknown): string | undefined {
  if (
    error instanceof AdminAttendanceReportsAnalyticsApiResponseError &&
    error.statusCode >= StatusCodes.BAD_REQUEST &&
    error.statusCode < StatusCodes.INTERNAL_SERVER_ERROR
  ) {
    return error.message;
  }
  return undefined;
}

/**
 * @description Coordinates URL date bounds, branch scope, and tenant-isolated TanStack Query reads for attendance reports.
 */
export function useAdminAttendanceReportsLogic() {
  const { user } = usePermissions();
  const searchParams = useSearchParams();
  const rawRange = searchParams.get('range');
  const dateRange: ReportDateRange = DATE_RANGES.includes(rawRange as ReportDateRange)
    ? (rawRange as ReportDateRange)
    : 'this_month';
  const queryStartDate = searchParams.get('startDate') ?? '';
  const queryEndDate = searchParams.get('endDate') ?? '';
  const presetRange = useMemo(
    () => getAdminAttendanceReportsPresetDateRange(dateRange === 'custom' ? 'this_month' : dateRange),
    [dateRange],
  );
  const dateBounds = useMemo(
    () =>
      dateRange === 'custom'
        ? { startDate: queryStartDate, endDate: queryEndDate }
        : { startDate: presetRange.startDate, endDate: presetRange.endDate },
    [dateRange, presetRange.endDate, presetRange.startDate, queryEndDate, queryStartDate],
  );
  const isCalendarRangeValid = isValidAdminAttendanceReportsDateRange(dateBounds.startDate, dateBounds.endDate);
  const isDateRangeTooLong = isCalendarRangeValid && !isWithinAdminAttendanceReportsMaxSpan(dateBounds.startDate, dateBounds.endDate);
  const isDateRangeValid = isCalendarRangeValid && !isDateRangeTooLong;
  const { selectedGymId } = useAdminAttendanceReportsStore();
  const tenantScope = useMemo(
    () => ({
      tenantId: user?.tenantId,
      branchId: selectedGymId !== 'all' ? selectedGymId : null,
      userId: user?.id,
    }),
    [user?.tenantId, selectedGymId, user?.id],
  );
  const params = useMemo(
    () => ({
      from: dateBounds.startDate,
      to: dateBounds.endDate,
      branchId: selectedGymId === 'all' ? undefined : selectedGymId,
    }),
    [dateBounds.endDate, dateBounds.startDate, selectedGymId],
  );

  const query = useQuery<AttendanceReportData>({
    queryKey: ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.scopedKey(
      tenantScope,
      'report',
      'attendance',
      dateRange,
      dateBounds.startDate,
      dateBounds.endDate,
      selectedGymId,
    ),
    queryFn: async () => {
      const response = await AdminAttendanceReportsApi.fetchAttendanceReport(params);
      if (!response.data) throw new Error('attendance report response contained no data');
      return response.data;
    },
    enabled: isDateRangeValid,
    staleTime: 300_000,
  });

  const { exportMutation, exportReport } = useAdminAttendanceReportsMutations();
  const handleExport = useCallback(
    async (format: AdminAttendanceReportsExportFormat) => {
      if (!isDateRangeValid) return;
      await exportReport({
        type: 'attendance',
        format,
        from: dateBounds.startDate,
        to: dateBounds.endDate,
        branchId: selectedGymId === 'all' ? undefined : selectedGymId,
      });
    },
    [dateBounds.endDate, dateBounds.startDate, exportReport, isDateRangeValid, selectedGymId],
  );
  const retryReport = useCallback(async () => {
    if (isDateRangeValid) await query.refetch();
  }, [isDateRangeValid, query]);

  return {
    reportData: query.data ?? null,
    status: isDateRangeValid ? query.status : 'error',
    queryError: query.error,
    errorMessage: resolveReportQueryError(query.error),
    retryReport,
    isDateRangeValid,
    isDateRangeTooLong,
    dateRange,
    startDate: dateBounds.startDate,
    endDate: dateBounds.endDate,
    exportStatus: exportMutation.status,
    handleExport,
  };
}
