// RESPONSIBILITY: Owns branch reference fixture data for Admin Finance SalaryAdvanceManagement.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_finance/finance_salary_advance_management/mocks/fixtures/AdminFinanceSalaryAdvanceManagementBranchReferenceMockFixtures.ts)

export const MOCK_FINANCE_SALARY_ADVANCE_BRANCH_REFERENCES = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Downtown Main' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Westside Gym' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Northside Arena' },
  { id: '11111111-1111-4111-8111-111111111104', name: 'Eastside Fitness' },
] as const;
