// RESPONSIBILITY: Maps real TENANT_DB revenue/method/plan/monthly/KPI rows under Rule 109/118 BIGINT precision.
// FLOW: QueryService -> mapRevenueReportData() -> JSON or RAG mapper.

import { REV_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-constants/admin-finance-revenue-report.constants';
import {
  computeRevenueTrend,
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-domain/admin-finance-revenue-report.domain';

import type {
  MonthlyRevenueRawRow,
  RevenueByGymRawRow,
  RevenueByMethodRawRow,
  RevenueByPlanRawRow,
  RevenueKpisRawRow,
  RevenueReportDataView,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';

export function mapRevenueReportData(input: {
  readonly byGym: readonly RevenueByGymRawRow[];
  readonly byMethod: readonly RevenueByMethodRawRow[];
  readonly byPlan: readonly RevenueByPlanRawRow[];
  readonly monthly: readonly MonthlyRevenueRawRow[];
  readonly kpis: RevenueKpisRawRow;
}): RevenueReportDataView {
  let sumRev = 0n;
  let sumExp = 0n;
  let sumPayroll = 0n;

  const revenueByGym = input.byGym.map((g) => {
    const rev = toMinorBigInt(g.grossRevenueMinor) - toMinorBigInt(g.refundsMinor);
    const prevRev = toMinorBigInt(g.prevGrossRevenueMinor) - toMinorBigInt(g.prevRefundsMinor);
    const payroll = toMinorBigInt(g.paidPayrollMinor);
    const exp = toMinorBigInt(g.approvedExpensesMinor) + payroll;
    const profit = rev - exp;
    const { trend, trendPercent } = computeRevenueTrend(rev, prevRev);

    sumRev += rev;
    sumExp += exp;
    sumPayroll += payroll;

    return {
      gymId: g.gymId,
      gymName: g.gymName,
      currency: g.currency,
      revenue: toSafeMinorNumber(rev),
      revenueMinor: rev.toString(),
      expenses: toSafeMinorNumber(exp),
      expensesMinor: exp.toString(),
      profit: toSafeMinorNumber(profit),
      profitMinor: profit.toString(),
      trend,
      trendPercent,
    };
  });

  const revenueByMethod = input.byMethod.map((m) => {
    const amt = toMinorBigInt(m.amountMinor);
    return { method: m.method, amount: toSafeMinorNumber(amt), amountMinor: amt.toString(), count: Number(m.count ?? 0) };
  });

  const revenueByPlan = input.byPlan.map((p) => {
    const amt = toMinorBigInt(p.amountMinor);
    return { planName: p.planName, amount: toSafeMinorNumber(amt), amountMinor: amt.toString(), count: Number(p.count ?? 0) };
  });

  const monthlyRevenue = input.monthly.map((mo) => {
    const rev = toMinorBigInt(mo.grossRevenueMinor) - toMinorBigInt(mo.refundsMinor);
    const exp = toMinorBigInt(mo.approvedExpensesMinor) + toMinorBigInt(mo.paidPayrollMinor);
    const profit = rev - exp;
    return {
      month: mo.month,
      revenue: toSafeMinorNumber(rev),
      revenueMinor: rev.toString(),
      expenses: toSafeMinorNumber(exp),
      expensesMinor: exp.toString(),
      profit: toSafeMinorNumber(profit),
      profitMinor: profit.toString(),
    };
  });

  const net = sumRev - sumExp;
  const currency = revenueByGym[0]?.currency ?? input.kpis.currency ?? REV_REPORT_DEFAULTS.CURRENCY;

  return {
    revenueByGym,
    revenueByMethod,
    revenueByPlan,
    monthlyRevenue,
    kpis: {
      currency,
      totalRevenue: toSafeMinorNumber(sumRev),
      totalRevenueMinor: sumRev.toString(),
      totalExpenses: toSafeMinorNumber(sumExp),
      totalExpensesMinor: sumExp.toString(),
      netProfit: toSafeMinorNumber(net),
      netProfitMinor: net.toString(),
      totalMembers: Number(input.kpis.totalMembers ?? 0),
      newMembers: Number(input.kpis.newMembers ?? 0),
      avgAttendanceRate: Math.max(0, Math.min(100, Number(input.kpis.avgAttendanceRate ?? 0))),
      totalPayroll: toSafeMinorNumber(sumPayroll),
      totalPayrollMinor: sumPayroll.toString(),
    },
  };
}
