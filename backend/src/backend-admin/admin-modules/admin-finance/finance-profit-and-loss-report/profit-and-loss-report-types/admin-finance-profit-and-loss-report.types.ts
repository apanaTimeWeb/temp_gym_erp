// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for finance-profit-and-loss-report (Rules 109, 118).
// FLOW: Repo -> Mapper -> QueryService -> QueryController.

export interface PnLReportRawRow {
  readonly gymId: string;
  readonly gymName: string;
  readonly currency: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly membershipRevenueMinor: string;
  readonly storeRevenueMinor: string;
  readonly staffCostMinor: string;
  readonly operationalCostMinor: string;
}

export interface PnLRowView {
  readonly gymId: string;
  readonly gymName: string;
  readonly currency: string;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly membershipRevenue: number;
  readonly membershipRevenueMinor: string;
  readonly storeRevenue: number;
  readonly storeRevenueMinor: string;
  readonly totalExpenses: number;
  readonly totalExpensesMinor: string;
  readonly staffCost: number;
  readonly staffCostMinor: string;
  readonly operationalCost: number;
  readonly operationalCostMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly profitMargin: number;
}

export interface PnLKpisView {
  readonly currency: string;
  readonly totalRevenue: number;
  readonly totalRevenueMinor: string;
  readonly totalExpenses: number;
  readonly totalExpensesMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly totalPayroll: number;
  readonly totalPayrollMinor: string;
}

export interface PnLBranchRefView {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export type PnLReportResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly pnlSummary: PnLRowView[]; readonly kpis: PnLKpisView };
  readonly requestId: string;
};

export type PnLBranchRefsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: PnLBranchRefView[];
  readonly requestId: string;
};
