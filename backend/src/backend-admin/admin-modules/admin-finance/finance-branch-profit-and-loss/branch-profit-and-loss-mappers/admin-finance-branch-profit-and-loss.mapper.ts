// RESPONSIBILITY: Maps real TENANT_DB per-branch Rule 118 P&L rows into canonical BranchPnlRecordView[] (zero fake splits).
// FLOW: QueryService -> mapBranchPnlRecord() -> filter/sort -> JSON or RAG mapper.

import {
  classifyPnlStatus,
  computeMarginPct,
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-domain/admin-finance-branch-profit-and-loss.domain';

import type {
  BranchPnlRawRow,
  BranchPnlRecordView,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';

export function mapBranchPnlRecord(row: BranchPnlRawRow): BranchPnlRecordView {
  const revenueMinor = toMinorBigInt(row.grossRevenueMinor) - toMinorBigInt(row.refundsMinor);
  const expensesMinor = toMinorBigInt(row.expensesMinor);
  const netProfitMinor = revenueMinor - expensesMinor;

  const prevRevenueMinor = toMinorBigInt(row.prevGrossRevenueMinor) - toMinorBigInt(row.prevRefundsMinor);
  const prevExpensesMinor = toMinorBigInt(row.prevExpensesMinor);

  const marginPct = computeMarginPct(revenueMinor, expensesMinor);
  const prevMarginPct = computeMarginPct(prevRevenueMinor, prevExpensesMinor);
  const momDelta = Math.round((marginPct - prevMarginPct) * 10) / 10;

  const memberships = toMinorBigInt(row.membershipMinor);
  const ptSessions = toMinorBigInt(row.ptMinor);
  const products = toMinorBigInt(row.productsMinor);
  const residual = revenueMinor - (memberships + ptSessions + products);
  const other = residual > 0n ? residual : 0n;

  return {
    branchId: row.branchId,
    branchName: row.branchName,
    location: row.location,
    currency: row.currency,
    revenue: toSafeMinorNumber(revenueMinor),
    revenueMinor: revenueMinor.toString(),
    expenses: toSafeMinorNumber(expensesMinor),
    expensesMinor: expensesMinor.toString(),
    netProfit: toSafeMinorNumber(netProfitMinor),
    netProfitMinor: netProfitMinor.toString(),
    marginPct,
    status: classifyPnlStatus(netProfitMinor),
    momDelta,
    revenueBreakdown: {
      memberships: toSafeMinorNumber(memberships),
      ptSessions: toSafeMinorNumber(ptSessions),
      products: toSafeMinorNumber(products),
      other: toSafeMinorNumber(other),
    },
    expenseBreakdown: {
      rent: toSafeMinorNumber(toMinorBigInt(row.rentMinor)),
      salaries: toSafeMinorNumber(toMinorBigInt(row.salariesMinor)),
      utilities: toSafeMinorNumber(toMinorBigInt(row.utilitiesMinor)),
      maintenance: toSafeMinorNumber(toMinorBigInt(row.maintenanceMinor)),
      marketing: toSafeMinorNumber(toMinorBigInt(row.marketingMinor)),
    },
  };
}
