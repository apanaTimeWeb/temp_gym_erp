// RESPONSIBILITY: Owns all deterministic Branch P&L fixture data within the P&L feature boundary.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_finance/finance_branch_profit_and_loss/mocks/fixtures/AdminFinanceBranchProfitAndLossMockFixtures.ts)

import { FINANCE_PNL_STATUS_FILTERS } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/constants/AdminFinanceBranchProfitAndLossConstants';
import type { BranchPnlRecord } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/types/AdminFinanceBranchProfitAndLossTypes';

export const MOCK_ADMIN_BRANCH_PNL: BranchPnlRecord[] = [
  {
    branchId: '11111111-1111-4111-8111-111111111101',
    branchName: 'Downtown Main',
    location: 'City Center',
    currency: 'INR',
    revenue: 1200000,
    revenueMinor: '1200000',
    expenses: 700000,
    expensesMinor: '700000',
    netProfit: 500000,
    netProfitMinor: '500000',
    marginPct: 41.7,
    status: FINANCE_PNL_STATUS_FILTERS.PROFITABLE,
    momDelta: 5.2,
    revenueBreakdown: { memberships: 900000, ptSessions: 200000, products: 50000, other: 50000 },
    expenseBreakdown: { rent: 300000, salaries: 250000, utilities: 50000, maintenance: 30000, marketing: 70000 }
  },
  {
    branchId: '11111111-1111-4111-8111-111111111102',
    branchName: 'Westside Gym',
    location: 'Westside Mall',
    currency: 'INR',
    revenue: 800000,
    revenueMinor: '800000',
    expenses: 850000,
    expensesMinor: '850000',
    netProfit: -50000,
    netProfitMinor: '-50000',
    marginPct: -6.3,
    status: FINANCE_PNL_STATUS_FILTERS.LOSS,
    momDelta: -2.1,
    revenueBreakdown: { memberships: 600000, ptSessions: 100000, products: 80000, other: 20000 },
    expenseBreakdown: { rent: 400000, salaries: 250000, utilities: 80000, maintenance: 50000, marketing: 70000 }
  }
];


// --- From AdminHrMockData.ts ---

function scalePnlRow(row: BranchPnlRecord, revFactor: number, expFactor: number): BranchPnlRecord {
  const revenue = Math.round(row.revenue * revFactor);
  const expenses = Math.round(row.expenses * expFactor);
  const netProfit = revenue - expenses;
  const marginPct = revenue > 0 ? Math.max(-100, Math.min(100, Math.round((netProfit / revenue) * 1000) / 10)) : (expenses > 0 ? -100 : 0);
  return {
    ...row,
    revenue,
    revenueMinor: String(revenue),
    expenses,
    expensesMinor: String(expenses),
    netProfit,
    netProfitMinor: String(netProfit),
    marginPct,
    status: netProfit > 0 ? FINANCE_PNL_STATUS_FILTERS.PROFITABLE : netProfit < 0 ? FINANCE_PNL_STATUS_FILTERS.LOSS : FINANCE_PNL_STATUS_FILTERS.BREAKEVEN,
  };
}

export const MOCK_ADMIN_BRANCH_PNL_BY_PERIOD: Record<string, BranchPnlRecord[]> = {
  THIS_MONTH: MOCK_ADMIN_BRANCH_PNL,
  LAST_MONTH: MOCK_ADMIN_BRANCH_PNL.map((row) => scalePnlRow(row, 0.94, 0.91)),
  Q1: MOCK_ADMIN_BRANCH_PNL.map((row) => scalePnlRow(row, 0.86, 0.88)),
  Q2: MOCK_ADMIN_BRANCH_PNL.map((row) => scalePnlRow(row, 1.03, 1.01)),
  Q3: MOCK_ADMIN_BRANCH_PNL.map((row) => scalePnlRow(row, 1.09, 1.07)),
  Q4: MOCK_ADMIN_BRANCH_PNL.map((row) => scalePnlRow(row, 1.15, 1.11)),
  THIS_YEAR: MOCK_ADMIN_BRANCH_PNL.map((row) => scalePnlRow(row, 1.18, 1.13)),
};
