// RESPONSIBILITY: Pure mapper converting raw TENANT_DB payout rows into Rule 109 PayoutWire DTOs.
// FLOW: ReadRepository -> mapPayoutRowToWire() -> QueryService.

import { PAYOUTS_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';
import {
  bigIntToSafeNumber,
  toBigIntSafe,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-domain/admin-finance-payouts-management.domain';

import type {
  PayoutWire,
  RawPayoutRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

function toIsoOrNull(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Maps a raw payout SQL row into a canonical PayoutWire DTO keeping exact BIGINT minor strings. */
export function mapPayoutRowToWire(row: RawPayoutRow): PayoutWire {
  const gross = toBigIntSafe(row.gross_revenue_minor);
  const payroll = toBigIntSafe(row.staff_payroll_minor);
  const opex = toBigIntSafe(row.operational_expenses_minor);
  const fee = toBigIntSafe(row.platform_fee_minor);
  const net = toBigIntSafe(row.net_profit_minor);
  const branchName = row.branch_name ?? row.branch_id;

  return {
    id: row.id,
    branchId: row.branch_id,
    gymId: row.branch_id,
    branchName,
    gymName: branchName,
    recipientName: row.recipient_name,
    month: row.period_month,
    amountMinor: Number(row.amount_minor ?? 0),
    grossRevenue: bigIntToSafeNumber(gross),
    grossRevenueMinor: gross.toString(),
    staffPayroll: bigIntToSafeNumber(payroll),
    staffPayrollMinor: payroll.toString(),
    operationalExpenses: bigIntToSafeNumber(opex),
    operationalExpensesMinor: opex.toString(),
    platformFee: bigIntToSafeNumber(fee),
    platformFeeMinor: fee.toString(),
    netProfit: bigIntToSafeNumber(net),
    netProfitMinor: net.toString(),
    currency: row.currency || PAYOUTS_LIMITS.DEFAULT_CURRENCY,
    payoutStatus: row.status,
    referenceCode: row.reference_code,
    paidOn: toIsoOrNull(row.paid_at),
    approvedBy: row.approved_by_user_id,
    approvedAt: toIsoOrNull(row.approved_at),
    rejectionReason: row.rejection_reason,
  };
}
