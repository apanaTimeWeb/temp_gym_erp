// RESPONSIBILITY: Owns branch reference fixture data for Admin Finance StaffLedgerManagement.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_finance/finance_staff_ledger_management/mocks/fixtures/AdminFinanceStaffLedgerManagementBranchReferenceMockFixtures.ts)

export const MOCK_FINANCE_STAFF_LEDGER_BRANCH_REFERENCES = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Downtown Main' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Westside Gym' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Northside Arena' },
  { id: '11111111-1111-4111-8111-111111111104', name: 'Eastside Fitness' },
] as const;
