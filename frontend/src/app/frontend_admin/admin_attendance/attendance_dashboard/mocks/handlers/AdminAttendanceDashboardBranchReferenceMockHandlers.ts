// RESPONSIBILITY: Owns module-local MSW branch reference handling under the 1:1 Admin attendance endpoint prefix.
// DATA FLOW: AdminAttendanceBranchReferenceApi → module-owned handler → module-owned fixture.

import { http, HttpResponse } from 'msw';
import { MOCK_ATTENDANCE_BRANCH_REFERENCES } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/fixtures/AdminAttendanceDashboardBranchReferenceMockFixtures';

export const adminAttendanceBranchReferenceMockHandlers = [
  http.get('*/api/v1/admin/attendance/branch-references', () => {
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: { items: MOCK_ATTENDANCE_BRANCH_REFERENCES },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
];
