// RESPONSIBILITY: Defines only the pnl report contracts owned by admin_finance/finance_profit_and_loss_report.
// DATA FLOW: Verified response schema → scoped API → query hook → owning report view.

export type ReportDateRange = 'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'custom';
export type AdminFinanceProfitAndLossReportExportFormat = 'pdf' | 'csv';

export interface PnLRow {
  gymId: string;
  gymName: string;
  currency?: string;
  revenue: number;
  revenueMinor?: string;
  membershipRevenue: number;
  membershipRevenueMinor?: string;
  storeRevenue: number;
  storeRevenueMinor?: string;
  totalExpenses: number;
  totalExpensesMinor?: string;
  staffCost: number;
  staffCostMinor?: string;
  operationalCost: number;
  operationalCostMinor?: string;
  netProfit: number;
  netProfitMinor?: string;
  profitMargin: number;
}

export interface AdminFinanceProfitAndLossReportQueryParams { from: string; to: string; branchId?: string; }
export interface AdminFinanceProfitAndLossReportExportParams extends AdminFinanceProfitAndLossReportQueryParams { type: 'pnl'; format: AdminFinanceProfitAndLossReportExportFormat; }

export interface PnLReportData {
  pnlSummary: PnLRow[];
  kpis: {
    currency?: string;
    totalRevenue: number;
    totalRevenueMinor?: string;
    totalExpenses: number;
    totalExpensesMinor?: string;
    netProfit: number;
    netProfitMinor?: string;
    totalPayroll: number;
    totalPayrollMinor?: string;
  };
}
