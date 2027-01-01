// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for finance-revenue-report (Rules 95, 109, 118).
// FLOW: Repos -> Mapper -> QueryService -> QueryController.

export type RevenueTrendDirection = 'UP' | 'DOWN' | 'FLAT';

export interface RevenueDateWindow {
  readonly from: string;
  readonly to: string;
  readonly fromMonth: string;
  readonly toMonth: string;
  readonly prevFrom: string;
  readonly prevTo: string;
  readonly timezone: string;
}

export interface RevenueByGymRawRow {
  readonly gymId: string;
  readonly gymName: string;
  readonly currency: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly prevGrossRevenueMinor: string;
  readonly prevRefundsMinor: string;
  readonly approvedExpensesMinor: string;
  readonly paidPayrollMinor: string;
}

export interface RevenueByMethodRawRow {
  readonly method: string;
  readonly amountMinor: string;
  readonly count: number;
}

export interface RevenueByPlanRawRow {
  readonly planName: string;
  readonly amountMinor: string;
  readonly count: number;
}

export interface MonthlyRevenueRawRow {
  readonly month: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly approvedExpensesMinor: string;
  readonly paidPayrollMinor: string;
}

export interface RevenueKpisRawRow {
  readonly currency: string;
  readonly totalMembers: number;
  readonly newMembers: number;
  readonly avgAttendanceRate: number;
}

export interface RevenueByGymView {
  readonly gymId: string;
  readonly gymName: string;
  readonly currency: string;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly expenses: number;
  readonly expensesMinor: string;
  readonly profit: number;
  readonly profitMinor: string;
  readonly trend: RevenueTrendDirection;
  readonly trendPercent: number;
}

export interface RevenueByMethodView {
  readonly method: string;
  readonly amount: number;
  readonly amountMinor: string;
  readonly count: number;
}

export interface RevenueByPlanView {
  readonly planName: string;
  readonly amount: number;
  readonly amountMinor: string;
  readonly count: number;
}

export interface MonthlyRevenueView {
  readonly month: string;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly expenses: number;
  readonly expensesMinor: string;
  readonly profit: number;
  readonly profitMinor: string;
}

export interface RevenueReportKpisView {
  readonly currency: string;
  readonly totalRevenue: number;
  readonly totalRevenueMinor: string;
  readonly totalExpenses: number;
  readonly totalExpensesMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly totalMembers: number;
  readonly newMembers: number;
  readonly avgAttendanceRate: number;
  readonly totalPayroll: number;
  readonly totalPayrollMinor: string;
}

export interface RevenueReportDataView {
  readonly revenueByGym: RevenueByGymView[];
  readonly revenueByMethod: RevenueByMethodView[];
  readonly revenueByPlan: RevenueByPlanView[];
  readonly monthlyRevenue: MonthlyRevenueView[];
  readonly kpis: RevenueReportKpisView;
}

export interface RevenueBranchRefView {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export type RevenueReportResult = {
  readonly success: true;
  readonly message: string;
  readonly data: RevenueReportDataView;
  readonly requestId: string;
};

export type RevenueBranchRefsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: RevenueBranchRefView[];
  readonly requestId: string;
};
