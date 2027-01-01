// RESPONSIBILITY: Fetches minimal branch reference data owned 1:1 by the Admin attendance API prefix.
// DATA FLOW: feature hook → feature API client → apiFetch transport → Zod validation → TanStack Query cache.

import { z } from 'zod';
import { ADMIN_ATTENDANCE_DASHBOARD_API } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/config/admin_attendance_dashboard.url_config';
import type { AdminAttendanceBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardBranchReferenceTypes';
import { adminAttendanceDashboardApiFetch as apiFetch } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardApiResponse';

const branchReferenceListSchema = z.object({
  items: z.array(z.object({ id: z.string(), name: z.string() })),
});

export const AdminAttendanceBranchReferenceApi = {
  fetchAttendanceBranchReferences: () =>
    apiFetch<{ items: AdminAttendanceBranchReference[] }>(
      ADMIN_ATTENDANCE_DASHBOARD_API.BRANCH_REFERENCES,
      { method: 'GET', dataSchema: branchReferenceListSchema },
    ),
};
