// RESPONSIBILITY: Owns branch reference fixture data for Admin attendance.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_attendance/attendance_dashboard/mocks/fixtures/AdminAttendanceDashboardBranchReferenceMockFixtures.ts)

export const MOCK_ATTENDANCE_BRANCH_REFERENCES = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Bandra West' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Powai' },
  { id: '11111111-1111-4111-8111-111111111104', name: 'Thane' },
] as const;
