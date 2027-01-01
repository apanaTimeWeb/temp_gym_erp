"use client";
// RESPONSIBILITY: Provides minimal branch options to the Admin attendance reports UI without cross-module imports.
// DATA FLOW: AdminAttendanceReportsBranchReferenceApi → tenant-scoped TanStack Query → Admin reports filter.

import { useQuery } from '@tanstack/react-query';
import { AdminAttendanceReportsBranchReferenceApi } from '@/app/frontend_admin/admin_attendance/attendance_reports/api/admin_attendance_reports_branch_reference_api';
import { ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS } from '@/app/frontend_admin/admin_attendance/attendance_reports/constants/AdminAttendanceReportsQueryKeys';
import { usePermissions } from '@/lib/usePermissions';

/** @description Fetches branch reference options under the reports attendance prefix with tenant scope. */
export function useAdminAttendanceReportsBranchReference() {
  const { user } = usePermissions();
  const tenantScope = { tenantId: user?.tenantId, userId: user?.id };

  return useQuery({
    queryKey: ADMIN_ATTENDANCE_REPORTS_QUERY_KEYS.scopedKey(tenantScope, 'branch-reference'),
    queryFn: async () => (await AdminAttendanceReportsBranchReferenceApi.fetchReportBranchReferences()).data?.items ?? [],
    staleTime: 300_000,
  });
}
