// RESPONSIBILITY: Owns branch reference fixture data for Admin hr.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_hr/hr_staff_management/mocks/fixtures/AdminHrManagementBranchReferenceMockFixtures.ts)

export const MOCK_HR_BRANCH_REFERENCES = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Downtown Main' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Westside Gym' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Northside Arena' },
  { id: '11111111-1111-4111-8111-111111111104', name: 'Eastside Fitness' },
] as const;
