// RESPONSIBILITY: Owns module-local MSW branch reference handling under Rule 11 attendance reports endpoint prefix.
// DATA FLOW: AdminAttendanceReportsBranchReferenceApi → module-owned handler → module-owned fixture.

import { http, HttpResponse } from 'msw';
import { MOCK_REPORTS_BRANCH_REFERENCES } from '@/app/frontend_admin/admin_attendance/attendance_reports/mocks/fixtures/AdminAttendanceReportsBranchReferenceMockFixtures';

export const adminAttendanceReportsBranchReferenceMockHandlers = [
  http.get('*/api/v1/admin/reports/attendance/branch-references', () => {
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: { items: MOCK_REPORTS_BRANCH_REFERENCES },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
];
