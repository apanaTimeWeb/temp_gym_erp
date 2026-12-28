// RESPONSIBILITY: Pure SQL-row to FE wire DTO mappers preserving integer minor units & ISO-4217 currency (Rules 34, 35, 109).
// FLOW: ReadRepository rows -> Mapper -> Wire DTOs (zero float division, zero fake TDS/tier values).

import {
  getPeriodEndDate,
  normalizeCurrency,
  toSafeMinorInt,
  toWirePayoutStatus,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-domain/trainer-earnings-overview-and-ledger.domain';

import type {
  RawEarningsKpiRow,
  RawPayrollHistoryRow,
  RawPayrollPendingRow,
  TrainerEarningsHistoryRowWire,
  TrainerEarningsKpisWire,
  TrainerEarningsPendingPayoutWire,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';

/** Maps aggregate SQL KPIs + completed coaching sessions count into FE wire KPIs. */
export function mapEarningsKpisToWire(
  kpiRow: RawEarningsKpiRow | undefined,
  sessionsCompleted: number,
  fallbackCurrency: string,
  hasBankAccount: boolean,
): TrainerEarningsKpisWire {
  return {
    totalEarnings: toSafeMinorInt(kpiRow?.total_earnings_minor),
    currency: normalizeCurrency(kpiRow?.currency ?? fallbackCurrency),
    pendingPayouts: toSafeMinorInt(kpiRow?.pending_payouts_minor),
    sessionsCompleted: Math.max(0, Math.trunc(sessionsCompleted)),
    commissionRate: 0,
    taxDeduction: 0,
    ...(hasBankAccount ? { bankAccount: 'On File' } : {}),
  };
}

/** Maps pending/partial payroll row into FE pending payout item (integer minor units). */
export function mapPendingPayrollToWire(row: RawPayrollPendingRow): TrainerEarningsPendingPayoutWire {
  return {
    id: row.id,
    period: row.period_month,
    amount: toSafeMinorInt(row.pending_minor),
    currency: normalizeCurrency(row.currency),
    status: toWirePayoutStatus(row.status),
    dueDate: getPeriodEndDate(row.period_month),
  };
}

/** Maps payroll run row into FE earnings ledger history row (integer minor units). */
export function mapPayrollHistoryToWire(row: RawPayrollHistoryRow): TrainerEarningsHistoryRowWire {
  const paidDate = row.paid_at
    ? (row.paid_at instanceof Date ? row.paid_at.toISOString().slice(0, 10) : String(row.paid_at).slice(0, 10))
    : getPeriodEndDate(row.period_month);
  return {
    id: row.id,
    date: paidDate,
    type: 'Commission',
    description: `Payroll ${row.period_month}`,
    amount: toSafeMinorInt(row.total_minor),
    currency: normalizeCurrency(row.currency),
    status: toWirePayoutStatus(row.status),
    tdsDeducted: 0,
    netPayout: toSafeMinorInt(row.paid_minor),
    ...(row.reference_code ? { invoiceNumber: row.reference_code } : {}),
  };
}
