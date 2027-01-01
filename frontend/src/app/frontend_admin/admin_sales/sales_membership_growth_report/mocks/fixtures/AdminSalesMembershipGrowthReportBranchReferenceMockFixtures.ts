// RESPONSIBILITY: Owns branch reference fixture data for Admin reports.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_sales/sales_membership_growth_report/mocks/fixtures/AdminSalesMembershipGrowthReportAnalyticsBranchReferenceMockFixtures.ts)

export const MOCK_REPORTS_BRANCH_REFERENCES = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Downtown Main' },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Westside Gym' },
  { id: '11111111-1111-4111-8111-111111111103', name: 'Northside Arena' },
] as const;
