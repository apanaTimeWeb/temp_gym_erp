// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for finance-summary (Rules 95, 109, 118).
// FLOW: Repos -> Mapper -> QueryService -> QueryController.

import type { FIN_SUMMARY_RANGES } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';

export type FinanceSummaryRange = (typeof FIN_SUMMARY_RANGES)[number];
export type FinanceSummaryBucket = 'month' | 'year';

export interface FinanceSummaryDateWindow {
  readonly range: FinanceSummaryRange;
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly periodFromMonth: string | null;
  readonly periodToMonth: string | null;
  readonly isAllTime: boolean;
  readonly bucket: FinanceSummaryBucket;
  readonly timezone: string;
}

export interface FinanceSummaryCurrencyTotal {
  readonly currency: string;
  readonly revenueMinor: string;
  readonly transactionCount: number;
}

export interface FinanceSummaryTotalsRawRow {
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly currencyTotals: readonly FinanceSummaryCurrencyTotal[];
  readonly totalGrossRevenueMinor: string;
  readonly totalRefundsMinor: string;
  readonly periodGrossRevenueMinor: string;
  readonly periodRefundsMinor: string;
  readonly pendingAmountMinor: string;
  readonly totalPayments: number;
  readonly totalApprovedExpensesMinor: string;
  readonly totalPaidPayrollMinor: string;
  readonly periodApprovedExpensesMinor: string;
  readonly periodPaidPayrollMinor: string;
}

export interface FinanceSummaryMethodRawRow {
  readonly method: string;
  readonly amountMinor: string;
  readonly count: number;
}

export interface FinanceSummarySeriesRawRow {
  readonly month: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
}

export interface FinanceSummaryMethodBreakdownView {
  readonly method: string;
  readonly amount: number;
  readonly amountMinor: string;
  readonly count: number;
}

export interface FinanceSummarySeriesPointView {
  readonly month: string;
  readonly revenue: number;
  readonly revenueMinor: string;
}

export interface FinanceSummaryByMethodCompatView {
  readonly UPI: number;
  readonly Cash: number;
  readonly Card: number;
  readonly NetBanking: number;
}

export interface FinanceSummaryDataView {
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly currencyTotals: FinanceSummaryCurrencyTotal[];
  readonly range: FinanceSummaryRange;
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly totalRevenue: number;
  readonly totalRevenueMinor: string;
  readonly monthlyRevenue: number;
  readonly monthlyRevenueMinor: string;
  readonly pendingAmount: number;
  readonly pendingAmountMinor: string;
  readonly totalPayments: number;
  readonly totalExpenses: number;
  readonly totalExpensesMinor: string;
  readonly approvedExpensesMinor: string;
  readonly totalPayrollMinor: string;
  readonly periodExpensesMinor: string;
  readonly periodPayrollMinor: string;
  readonly periodNetProfitMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly otherMethodsMinor: string;
  readonly revenueByMethod: FinanceSummaryByMethodCompatView;
  readonly revenueByMethodBreakdown: FinanceSummaryMethodBreakdownView[];
  readonly monthlyData: FinanceSummarySeriesPointView[];
}

export type FinanceSummaryResult = {
  readonly success: true;
  readonly message: string;
  readonly data: FinanceSummaryDataView;
  readonly requestId: string;
};
