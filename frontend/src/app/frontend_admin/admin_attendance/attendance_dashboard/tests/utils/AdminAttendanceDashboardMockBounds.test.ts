// RESPONSIBILITY: Verifies bounded mock HTTP pagination parameters and records handler path integrity.
// DATA FLOW: test setup → normalizeAdminAttendanceDashboardMockPagination → bounds assertions.

import { describe, expect, it } from 'vitest';
import { adminAttendanceMockHandlers } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/handlers/AdminAttendanceDashboardMockHandlers';
import { normalizeAdminAttendanceDashboardMockPagination } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardMockPagination';

describe('AdminAttendanceDashboard mock HTTP bounds', () => {
  it('bounds huge page sizes and rejects malformed integers', () => {
    expect(normalizeAdminAttendanceDashboardMockPagination('999999', 10, 100)).toBe(100);
    expect(normalizeAdminAttendanceDashboardMockPagination('3', 10, 100)).toBe(3);
    for (const raw of ['-1', '0', '2.5', 'Infinity', '1e9', ' 2 ', '9007199254740992']) {
      expect(normalizeAdminAttendanceDashboardMockPagination(raw, 10, 100)).toBe(10);
    }
  });

  it('registers bounded records handler cleanly', () => {
    const handler = adminAttendanceMockHandlers.find((item) => String(item.info.path).endsWith('/api/v1/admin/attendance/records'));
    expect(handler).toBeDefined();
    expect(normalizeAdminAttendanceDashboardMockPagination('999999', 1, 100_000)).toBe(100_000);
  });
});
