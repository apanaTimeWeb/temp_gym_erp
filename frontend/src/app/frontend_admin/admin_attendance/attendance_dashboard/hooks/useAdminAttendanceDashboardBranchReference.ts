"use client";
// RESPONSIBILITY: Provides minimal branch options to the Admin attendance UI without cross-module imports.
// DATA FLOW: AdminAttendanceBranchReferenceApi → tenant-scoped TanStack Query → Admin attendance toolbar & staff table.

import { useQuery } from '@tanstack/react-query';
import { AdminAttendanceBranchReferenceApi } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_branch_reference_api';
import { ADMIN_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardQueryKeys';
import { usePermissions } from '@/lib/usePermissions';

/**
 * @description Fetches branch reference options owned by the Admin attendance prefix without sibling coupling.
 * @dependencies Consumes ADMIN_ATTENDANCE_QUERY_KEYS, AdminAttendanceBranchReferenceApi, usePermissions.
 * @edge-case Preserves empty array fallback cleanly via consumers while keeping error state explicit on query object.
 */
export function useAdminAttendanceBranchReference() {
  const { user } = usePermissions();
  const tenantScope = { tenantId: user?.tenantId, userId: user?.id };

  return useQuery({
    queryKey: ADMIN_ATTENDANCE_QUERY_KEYS.scopedKey(tenantScope, 'branch-reference'),
    queryFn: async () => {
      const response = await AdminAttendanceBranchReferenceApi.fetchAttendanceBranchReferences();
      return response.data?.items ?? [];
    },
    staleTime: 300_000,
  });
}
