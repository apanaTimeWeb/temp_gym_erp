// RESPONSIBILITY: Owns module-local fixture or mock-state data for finance_plan_revenue_analytics; it does not persist production business entities.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_finance/finance_plan_revenue_analytics/mocks/fixtures/AdminFinancePlanRevenueAnalyticsMockFixtures.ts)

import type { PlanRevenueRecord } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/types/AdminFinancePlanRevenueAnalyticsTypes';

export const MOCK_ADMIN_PLAN_REVENUE: PlanRevenueRecord[] = [
  {
    id: '29719d12-7228-47d1-96ea-05bc20045c3f',
    planName: 'Annual Pro',
    tier: 'GOLD',
    currency: 'INR',
    totalRevenue: 2160000,
    activeSubscriptions: 120,
    newSignups: 15,
    renewalRate: 92.5
  },
  {
    id: 'ee46fcd8-a98a-4869-82a6-101cff898d70',
    planName: 'Quarterly Classic',
    tier: 'SILVER',
    currency: 'INR',
    totalRevenue: 800000,
    activeSubscriptions: 200,
    newSignups: 40,
    renewalRate: 75.0
  },
  {
    id: 'e5b01ec5-af1f-4b49-8bbb-cb7d4399856d',
    planName: 'Monthly Basic',
    tier: 'BRONZE',
    currency: 'INR',
    totalRevenue: 350000,
    activeSubscriptions: 350,
    newSignups: 85,
    renewalRate: 45.5
  }
];
