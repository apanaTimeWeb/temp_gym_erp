// RESPONSIBILITY: Owns branch reference fixture data for Admin reports.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_attendance/attendance_reports/mocks/fixtures/AdminAttendanceReportsAnalyticsBranchReferenceMockFixtures.ts)

// Mock-only scope options match the three declared attendance fixtures; these are NOT production branch/gym identity assertions.
export const MOCK_REPORTS_BRANCH_REFERENCES = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Downtown Main' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Westside Gym' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Northside Arena' },
] as const;
