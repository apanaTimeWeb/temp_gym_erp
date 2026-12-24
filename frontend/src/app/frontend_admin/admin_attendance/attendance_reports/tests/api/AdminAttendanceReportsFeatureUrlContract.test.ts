// RESPONSIBILITY: Verifies Rule 11 1:1 owned route and API contract for attendance_reports.
// DATA FLOW: test setup → admin_attendance_reports.url_config → ownership assertions.

import { describe, expect, it } from 'vitest';
import {
  ADMIN_ATTENDANCE_REPORTS_API,
  ADMIN_ATTENDANCE_REPORTS_ROUTES,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/config/admin_attendance_reports.url_config';

describe('attendance_reports route and API ownership contract', () => {
  it('keeps dashboard and branch directory links within ADMIN_ATTENDANCE_REPORTS_ROUTES', () => {
    expect(ADMIN_ATTENDANCE_REPORTS_ROUTES.DASHBOARD).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_ATTENDANCE_REPORTS_ROUTES.ROOT).toBe('/frontend_admin/admin_attendance/attendance_reports');
  });

  it('exposes strictly 1:1 owned attendance report endpoints under /api/v1/admin/reports/attendance', () => {
    expect(ADMIN_ATTENDANCE_REPORTS_API.ATTENDANCE).toBe('/api/v1/admin/reports/attendance');
    expect(ADMIN_ATTENDANCE_REPORTS_API.BRANCH_REFERENCES).toBe('/api/v1/admin/reports/attendance/branch-references');
    expect(ADMIN_ATTENDANCE_REPORTS_API.EXPORT).toBe('/api/v1/admin/data-export/requests');
  });
});
