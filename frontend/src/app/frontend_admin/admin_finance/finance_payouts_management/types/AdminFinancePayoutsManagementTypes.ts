// RESPONSIBILITY: TypeScript types for the Admin Payouts module.
// DATA FLOW: URL/API schema and module state → typed contracts → feature API/hooks/components/tests (admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementTypes.ts)

export type PayoutTab = 'summary' | 'pnl';
export type PayoutSortKey = 'gymName' | 'month' | 'grossRevenue' | 'staffPayroll' | 'operationalExpenses' | 'platformFee' | 'netProfit' | 'payoutStatus';
export type PnlSortKey = 'gymName' | 'month' | 'revenue' | 'cogs' | 'grossProfit' | 'staffCost' | 'rentUtilities' | 'marketing' | 'miscExpenses' | 'ebitda' | 'tax' | 'netProfit';
export type PnlSortDirection = 'asc' | 'desc';
export type PayoutSortDirection = 'asc' | 'desc';
export type GymPayoutStatus = 'paid' | 'pending' | 'processing' | 'failed';

export interface GymPayout {
  id?: string;
  gymId: string;
  branchId?: string;
  gymName: string;
  month: string;
  currency?: string;
  grossRevenue: number;
  grossRevenueMinor?: string;
  staffPayroll: number;
  staffPayrollMinor?: string;
  operationalExpenses: number;
  operationalExpensesMinor?: string;
  platformFee: number;
  platformFeeMinor?: string;
  netProfit: number;
  netProfitMinor?: string;
  payoutStatus: GymPayoutStatus;
  paidOn?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export interface PnLEntry {
  gymId: string;
  gymName: string;
  month: string;
  currency?: string;
  revenue: number;
  revenueMinor?: string;
  cogs: number;
  grossProfit: number;
  grossProfitMinor?: string;
  staffCost: number;
  staffCostMinor?: string;
  rentUtilities: number;
  marketing: number;
  miscExpenses: number;
  ebitda: number;
  ebitdaMinor?: string;
  tax: number;
  taxMinor?: string;
  netProfit: number;
  netProfitMinor?: string;
}

export interface PayoutsKPIData {
  currency?: string;
  hasMixedCurrencies?: boolean;
  totalNetProfit: number;
  totalNetProfitMinor?: string;
  totalGrossRevenue: number;
  totalGrossRevenueMinor?: string;
  totalExpenses: number;
  totalExpensesMinor?: string;
  pendingPayouts: number;
}
