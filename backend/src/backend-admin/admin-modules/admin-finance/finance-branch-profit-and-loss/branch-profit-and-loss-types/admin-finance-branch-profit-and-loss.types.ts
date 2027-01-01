// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for finance-branch-profit-and-loss (Rules 95, 109, 118).
// FLOW: Repo -> Mapper -> QueryService -> QueryController.

import type { BranchPnlPeriod } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-constants/admin-finance-branch-profit-and-loss.constants';

export type BranchPnlStatus = 'PROFITABLE' | 'BREAKEVEN' | 'LOSS';

export interface BranchPnlDateWindow {
  readonly period: BranchPnlPeriod;
  readonly startDate: string;
  readonly endDate: string;
  readonly prevStartDate: string;
  readonly prevEndDate: string;
  readonly timezone: string;
}

export interface BranchPnlRawRow {
  readonly branchId: string;
  readonly branchName: string;
  readonly location: string;
  readonly currency: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly expensesMinor: string;
  readonly prevGrossRevenueMinor: string;
  readonly prevRefundsMinor: string;
  readonly prevExpensesMinor: string;
  readonly membershipMinor: string;
  readonly ptMinor: string;
  readonly productsMinor: string;
  readonly rentMinor: string;
  readonly salariesMinor: string;
  readonly utilitiesMinor: string;
  readonly maintenanceMinor: string;
  readonly marketingMinor: string;
}

export interface BranchRevenueBreakdownView {
  readonly memberships: number;
  readonly ptSessions: number;
  readonly products: number;
  readonly other: number;
}

export interface BranchExpenseBreakdownView {
  readonly rent: number;
  readonly salaries: number;
  readonly utilities: number;
  readonly maintenance: number;
  readonly marketing: number;
}

export interface BranchPnlRecordView {
  readonly branchId: string;
  readonly branchName: string;
  readonly location: string;
  readonly currency: string;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly expenses: number;
  readonly expensesMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly marginPct: number;
  readonly status: BranchPnlStatus;
  readonly momDelta: number;
  readonly revenueBreakdown: BranchRevenueBreakdownView;
  readonly expenseBreakdown: BranchExpenseBreakdownView;
}

export type BranchPnlListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: BranchPnlRecordView[];
  readonly requestId: string;
};
