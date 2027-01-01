// RESPONSIBILITY: Maps real TENANT_DB P&L rows + KPI rollups under Rule 109/118 BIGINT precision.
// FLOW: QueryService -> mapPnLReportData() -> JSON or RAG mapper.

import { PNL_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-constants/admin-finance-profit-and-loss-report.constants';
import {
  computeProfitMargin,
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-domain/admin-finance-profit-and-loss-report.domain';

import type {
  PnLKpisView,
  PnLReportRawRow,
  PnLRowView,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-types/admin-finance-profit-and-loss-report.types';

export function mapPnLReportData(rawRows: readonly PnLReportRawRow[]): { pnlSummary: PnLRowView[]; kpis: PnLKpisView } {
  let sumRev = 0n;
  let sumExp = 0n;
  let sumPayroll = 0n;

  const pnlSummary: PnLRowView[] = rawRows.map((row) => {
    const rev = toMinorBigInt(row.grossRevenueMinor) - toMinorBigInt(row.refundsMinor);
    const mem = toMinorBigInt(row.membershipRevenueMinor);
    const store = toMinorBigInt(row.storeRevenueMinor);
    const staff = toMinorBigInt(row.staffCostMinor);
    const ops = toMinorBigInt(row.operationalCostMinor);
    const totalExp = staff + ops;
    const net = rev - totalExp;

    sumRev += rev;
    sumExp += totalExp;
    sumPayroll += staff;

    return {
      gymId: row.gymId,
      gymName: row.gymName,
      currency: row.currency,
      revenue: toSafeMinorNumber(rev),
      revenueMinor: rev.toString(),
      membershipRevenue: toSafeMinorNumber(mem),
      membershipRevenueMinor: mem.toString(),
      storeRevenue: toSafeMinorNumber(store),
      storeRevenueMinor: store.toString(),
      totalExpenses: toSafeMinorNumber(totalExp),
      totalExpensesMinor: totalExp.toString(),
      staffCost: toSafeMinorNumber(staff),
      staffCostMinor: staff.toString(),
      operationalCost: toSafeMinorNumber(ops),
      operationalCostMinor: ops.toString(),
      netProfit: toSafeMinorNumber(net),
      netProfitMinor: net.toString(),
      profitMargin: computeProfitMargin(rev, totalExp),
    };
  });

  const sumNet = sumRev - sumExp;
  const currency = pnlSummary[0]?.currency ?? PNL_REPORT_DEFAULTS.CURRENCY;
  const kpis: PnLKpisView = {
    currency,
    totalRevenue: toSafeMinorNumber(sumRev),
    totalRevenueMinor: sumRev.toString(),
    totalExpenses: toSafeMinorNumber(sumExp),
    totalExpensesMinor: sumExp.toString(),
    netProfit: toSafeMinorNumber(sumNet),
    netProfitMinor: sumNet.toString(),
    totalPayroll: toSafeMinorNumber(sumPayroll),
    totalPayrollMinor: sumPayroll.toString(),
  };

  return { pnlSummary, kpis };
}
