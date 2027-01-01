// RESPONSIBILITY: Pure BIGINT running-balance, per-currency isolation, period-month, and sort helpers for staff ledger (zero ORM deps, Rules 109, 119).
// FLOW: QueryService/Mapper -> pure deterministic math without floating-point drift.

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import {
  STAFF_LEDGER_LIMITS,
  type StaffLedgerSortDirection,
  type StaffLedgerSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';
import { LedgerEntryDirection } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-entry.entity';

import type {
  LedgerEntryWire,
  RawStaffLedgerRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Safely parses PostgreSQL BIGINT string/number into exact BigInt. */
export function toExactBigInt(raw: string | number | null | undefined): bigint {
  if (raw === null || raw === undefined) return 0n;
  const s = String(raw).trim();
  if (!/^-?\d+$/.test(s)) return 0n;
  return BigInt(s);
}

/** Resolves current `YYYY-MM` period month in tenant business timezone (Rule 71). */
export function resolveTenantPeriodMonth(now: Date, rawTimezone: string | null | undefined): string {
  const tz = rawTimezone && isValidIanaTimezone(rawTimezone) ? rawTimezone : STAFF_LEDGER_LIMITS.DEFAULT_TIMEZONE;
  return formatDateInTimezone(now, tz).slice(0, 7);
}

/** Computes exact per-currency running balances in chronological order (never mixes INR + USD). */
export function buildLedgerEntriesWithRunningBalance(
  rows: readonly RawStaffLedgerRow[],
): LedgerEntryWire[] {
  const runningByCurrency = new Map<string, bigint>();
  return rows.map((row) => {
    const currency = row.currency || STAFF_LEDGER_LIMITS.DEFAULT_CURRENCY;
    const amount = toExactBigInt(row.amount_minor);
    const opening = runningByCurrency.get(currency) ?? 0n;
    const isCredit = row.direction === LedgerEntryDirection.CREDIT;
    const credit = isCredit ? amount : 0n;
    const debit = isCredit ? 0n : amount;
    const balance = opening + credit - debit;
    runningByCurrency.set(currency, balance);

    const out: {
      id: string;
      staffId: string;
      journalId: string;
      date: string;
      type: string;
      direction: LedgerEntryDirection;
      currency: string;
      credit: number;
      debit: number;
      balance: number;
      openingBalance: number;
      creditMinor: string;
      debitMinor: string;
      balanceMinor: string;
      openingBalanceMinor: string;
      notes?: string;
      referenceNo?: string;
      paymentMode?: string;
    } = {
      id: row.id,
      staffId: row.staff_id,
      journalId: row.journal_id,
      date: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      type: row.entry_type,
      direction: row.direction,
      currency,
      credit: Number(credit),
      debit: Number(debit),
      balance: Number(balance),
      openingBalance: Number(opening),
      creditMinor: credit.toString(),
      debitMinor: debit.toString(),
      balanceMinor: balance.toString(),
      openingBalanceMinor: opening.toString(),
      referenceNo: `${row.reference_type}:${row.reference_id}`,
    };
    if (row.narration) out.notes = row.narration;
    if (row.payment_method) out.paymentMode = row.payment_method;
    return out;
  });
}

/** Applies deterministic post-balance sorting so running balances remain mathematically intact. */
export function sortLedgerEntries(
  entries: readonly LedgerEntryWire[],
  sortKey: StaffLedgerSortKey,
  sortDir: StaffLedgerSortDirection,
): LedgerEntryWire[] {
  const dir = sortDir === 'desc' ? -1 : 1;
  return [...entries].sort((a, b) => {
    let cmp = 0;
    if (sortKey === 'date') cmp = a.date.localeCompare(b.date);
    else if (sortKey === 'type') cmp = a.type.localeCompare(b.type);
    else if (sortKey === 'credit') cmp = toExactBigInt(a.creditMinor) < toExactBigInt(b.creditMinor) ? -1 : toExactBigInt(a.creditMinor) > toExactBigInt(b.creditMinor) ? 1 : 0;
    else if (sortKey === 'debit') cmp = toExactBigInt(a.debitMinor) < toExactBigInt(b.debitMinor) ? -1 : toExactBigInt(a.debitMinor) > toExactBigInt(b.debitMinor) ? 1 : 0;
    else cmp = toExactBigInt(a.balanceMinor) < toExactBigInt(b.balanceMinor) ? -1 : toExactBigInt(a.balanceMinor) > toExactBigInt(b.balanceMinor) ? 1 : 0;
    return cmp !== 0 ? cmp * dir : a.id.localeCompare(b.id);
  });
}
