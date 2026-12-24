// RESPONSIBILITY: Internal raw PG row types and Rule 109/118 wire contracts for finance-payouts-management.
// FLOW: Read/Pnl Repositories -> Mapper/Domain -> Service/Controller.

import type { PayoutStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/payout.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public branch payout record wire contract (FE-compatible aliases + Rule 109 BIGINT strings). */
export interface PayoutWire {
  readonly id: string;
  readonly branchId: string;
  readonly gymId: string;
  readonly branchName: string;
  readonly gymName: string;
  readonly recipientName: string;
  readonly month: string | null;
  readonly amountMinor: number;
  readonly grossRevenue: number;
  readonly grossRevenueMinor: string;
  readonly staffPayroll: number;
  readonly staffPayrollMinor: string;
  readonly operationalExpenses: number;
  readonly operationalExpensesMinor: string;
  readonly platformFee: number;
  readonly platformFeeMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly currency: string;
  readonly payoutStatus: PayoutStatus;
  readonly referenceCode: string | null;
  readonly paidOn: string | null;
  readonly approvedBy: string | null;
  readonly approvedAt: string | null;
  readonly rejectionReason: string | null;
}

/** Public real-DB per-branch monthly P&L entry (`cogs` = 0 explicitly until COGS table exists). */
export interface PnLEntryWire {
  readonly branchId: string;
  readonly gymId: string;
  readonly branchName: string;
  readonly gymName: string;
  readonly month: string;
  readonly currency: string;
  readonly revenue: number;
  readonly revenueMinor: string;
  readonly cogs: number;
  readonly grossProfit: number;
  readonly grossProfitMinor: string;
  readonly staffCost: number;
  readonly staffCostMinor: string;
  readonly rentUtilities: number;
  readonly marketing: number;
  readonly miscExpenses: number;
  readonly ebitda: number;
  readonly ebitdaMinor: string;
  readonly tax: number;
  readonly taxMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
}

/** Rule 109 KPI rollup with explicit currency & mixed-currency safety. */
export interface PayoutsKpiWire {
  readonly totalNetProfit: number;
  readonly totalNetProfitMinor: string;
  readonly totalGrossRevenue: number;
  readonly totalGrossRevenueMinor: string;
  readonly totalExpenses: number;
  readonly totalExpensesMinor: string;
  readonly pendingPayouts: number;
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
}

export interface PayoutsListResult {
  readonly data: PayoutWire[];
  readonly meta: PaginationMeta;
  readonly message: string;
}

export interface PayoutDetailResult {
  readonly data: PayoutWire;
  readonly message: string;
}

export interface PayoutsPnlResult {
  readonly data: PnLEntryWire[];
  readonly message: string;
}

export interface PayoutsKpiResult {
  readonly data: PayoutsKpiWire;
  readonly message: string;
}

export interface RawPayoutRow {
  readonly id: string;
  readonly branch_id: string;
  readonly branch_name: string | null;
  readonly recipient_name: string;
  readonly period_month: string | null;
  readonly amount_minor: number;
  readonly gross_revenue_minor: string;
  readonly staff_payroll_minor: string;
  readonly operational_expenses_minor: string;
  readonly platform_fee_minor: string;
  readonly net_profit_minor: string;
  readonly currency: string;
  readonly status: PayoutStatus;
  readonly reference_code: string | null;
  readonly paid_at: Date | string | null;
  readonly approved_by_user_id: string | null;
  readonly approved_at: Date | string | null;
  readonly rejection_reason: string | null;
}

export interface RawPayoutKpiCurrencyRow {
  readonly currency: string;
  readonly gross_revenue_minor: string;
  readonly staff_payroll_minor: string;
  readonly operational_expenses_minor: string;
  readonly platform_fee_minor: string;
  readonly net_profit_minor: string;
  readonly pending_count: number;
}

export interface RawPnlComponentRow {
  readonly branch_id: string;
  readonly branch_name: string;
  readonly month: string;
  readonly currency: string;
  readonly revenue_minor: string;
  readonly tax_minor: string;
  readonly staff_cost_minor: string;
  readonly rent_utilities_minor: string;
  readonly marketing_minor: string;
  readonly misc_expenses_minor: string;
}
