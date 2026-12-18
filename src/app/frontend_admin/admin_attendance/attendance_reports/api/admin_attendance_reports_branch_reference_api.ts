// RESPONSIBILITY: Fetches minimal branch reference data owned 1:1 by the Admin attendance reports prefix.
// DATA FLOW: feature hook → feature API client → apiFetch transport → Zod validation → UI/cache.

import { z } from 'zod';
import { ADMIN_ATTENDANCE_REPORTS_API } from '@/app/frontend_admin/admin_attendance/attendance_reports/config/admin_attendance_reports.url_config';
import type { AdminAttendanceReportsBranchReference } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsBranchReferenceTypes';
import { adminAttendanceReportsAnalyticsApiFetch as apiFetch } from '@/app/frontend_admin/admin_attendance/attendance_reports/utils/AdminAttendanceReportsApiResponse';

const branchReferenceSchema = z.object({
  items: z.array(z.object({ id: z.string(), name: z.string() })),
});

export const AdminAttendanceReportsBranchReferenceApi = {
  fetchReportBranchReferences: () =>
    apiFetch<{ items: AdminAttendanceReportsBranchReference[] }>(
      ADMIN_ATTENDANCE_REPORTS_API.BRANCH_REFERENCES,
      { method: 'GET', dataSchema: branchReferenceSchema },
    ),
};
