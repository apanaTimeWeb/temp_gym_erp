// RESPONSIBILITY: Maps real TENANT_DB summary totals, per-method rows, and series points under Rule 109/118 BIGINT precision.
// FLOW: QueryService -> mapFinanceSummaryData() -> JSON or RAG mapper.

import {
  FIN_SUMMARY_DEFAULTS,
  FIN_SUMMARY_PAYMENT_METHODS,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';
import {
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-domain/admin-finance-summary.domain';

import type {
  FinanceSummaryDataView,
  FinanceSummaryDateWindow,
  FinanceSummaryMethodRawRow,
  FinanceSummarySeriesRawRow,
  FinanceSummaryTotalsRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

/** Pure mapper preserving exact per-enum methods (never lumping CHEQUE/ONLINE_GATEWAY into NetBanking). */
export function mapFinanceSummaryData(input: {
  readonly window: FinanceSummaryDateWindow;
  readonly totals: FinanceSummaryTotalsRawRow;
  readonly byMethod: readonly FinanceSummaryMethodRawRow[];
  readonly series: readonly FinanceSummarySeriesRawRow[];
}): FinanceSummaryDataView {
  const { window: w, totals } = input;
  const totalRev = toMinorBigInt(totals.totalGrossRevenueMinor) - toMinorBigInt(totals.totalRefundsMinor);
  const periodRev = toMinorBigInt(totals.periodGrossRevenueMinor) - toMinorBigInt(totals.periodRefundsMinor);
  const pending = toMinorBigInt(totals.pendingAmountMinor);
  const approvedExp = toMinorBigInt(totals.totalApprovedExpensesMinor);
  const totalPayroll = toMinorBigInt(totals.totalPaidPayrollMinor);
  const totalExp = approvedExp + totalPayroll;
  const netProfit = totalRev - totalExp;
  const periodApprovedExp = toMinorBigInt(totals.periodApprovedExpensesMinor);
  const periodPayroll = toMinorBigInt(totals.periodPaidPayrollMinor);
  const periodExp = periodApprovedExp + periodPayroll;
  const periodNet = periodRev - periodExp;
  // BUG-0263: Align headline expenses/netProfit with the selected period window (Rule 118 P&L parity).
  const hasPeriodWindow = w.periodStart !== null && w.periodEnd !== null;
  const headlineExp = hasPeriodWindow ? periodExp : totalExp;
  const headlineNet = hasPeriodWindow ? periodNet : netProfit;
  const headlinePayroll = hasPeriodWindow ? periodPayroll : totalPayroll;

  const byKey = new Map<string, { amount: bigint; count: number }>();
  for (const row of input.byMethod) {
    byKey.set(row.method, { amount: toMinorBigInt(row.amountMinor), count: Number(row.count ?? 0) });
  }

  const breakdown = FIN_SUMMARY_PAYMENT_METHODS.map((method) => {
    const entry = byKey.get(method) ?? { amount: 0n, count: 0 };
    return {
      method,
      amount: toSafeMinorNumber(entry.amount),
      amountMinor: entry.amount.toString(),
      count: entry.count,
    };
  });

  const upi = byKey.get('UPI')?.amount ?? 0n;
  const cash = byKey.get('CASH')?.amount ?? 0n;
  const card = byKey.get('CARD')?.amount ?? 0n;
  const bankTransfer = byKey.get('BANK_TRANSFER')?.amount ?? 0n;
  const cheque = byKey.get('CHEQUE')?.amount ?? 0n;
  const onlineGateway = byKey.get('ONLINE_GATEWAY')?.amount ?? 0n;
  const otherMethods = cheque + onlineGateway;

  const monthlyData = input.series.map((s) => {
    const rev = toMinorBigInt(s.grossRevenueMinor) - toMinorBigInt(s.refundsMinor);
    return {
      month: s.month,
      revenue: toSafeMinorNumber(rev),
      revenueMinor: rev.toString(),
    };
  });

  return {
    currency: totals.currency || FIN_SUMMARY_DEFAULTS.CURRENCY,
    hasMixedCurrencies: totals.hasMixedCurrencies,
    currencyTotals: [...totals.currencyTotals],
    range: w.range,
    periodStart: w.periodStart,
    periodEnd: w.periodEnd,
    totalRevenue: toSafeMinorNumber(totalRev),
    totalRevenueMinor: totalRev.toString(),
    monthlyRevenue: toSafeMinorNumber(periodRev),
    monthlyRevenueMinor: periodRev.toString(),
    pendingAmount: toSafeMinorNumber(pending),
    pendingAmountMinor: pending.toString(),
    totalPayments: Number(totals.totalPayments ?? 0),
    totalExpenses: toSafeMinorNumber(headlineExp),
    totalExpensesMinor: headlineExp.toString(),
    approvedExpensesMinor: (hasPeriodWindow ? periodApprovedExp : approvedExp).toString(),
    totalPayrollMinor: headlinePayroll.toString(),
    periodExpensesMinor: periodExp.toString(),
    periodPayrollMinor: periodPayroll.toString(),
    periodNetProfitMinor: periodNet.toString(),
    netProfit: toSafeMinorNumber(headlineNet),
    netProfitMinor: headlineNet.toString(),
    otherMethodsMinor: otherMethods.toString(),
    revenueByMethod: {
      UPI: toSafeMinorNumber(upi),
      Cash: toSafeMinorNumber(cash),
      Card: toSafeMinorNumber(card),
      NetBanking: toSafeMinorNumber(bankTransfer),
    },
    revenueByMethodBreakdown: breakdown,
    monthlyData,
  };
}
