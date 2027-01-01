// RESPONSIBILITY: Pure receipt URL protocol sanitizer, date-only formatter, and BigInt currency aggregator (zero ORM deps, Rules 17, 109, 118).
// FLOW: Mapper/Service -> pure deterministic helpers.

import { EXPENSES_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';

import type { ExpenseCurrencyTotalRow } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

/** Allows strictly http/https URLs; blocks javascript:, data:, or malformed strings (XSS guard). */
export function sanitizeExpenseReceiptUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Formats PostgreSQL DATE value as strict YYYY-MM-DD without UTC shifting. */
export function toExpenseDateOnly(val: Date | string): string {
  if (typeof val === 'string') return val.slice(0, 10);
  const y = val.getFullYear();
  const m = String(val.getMonth() + 1).padStart(2, '0');
  const d = String(val.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface ComputedExpenseTotals {
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly totalAmount: number;
  readonly totalAmountMinor: string;
  readonly approvedTotalAmountMinor: string;
}

/** Aggregates per-currency BIGINT rows safely without mixing currencies or losing precision (Rules 109 & 118). */
export function computeExpenseTotals(
  rows: readonly ExpenseCurrencyTotalRow[],
  fallbackCurrency: string = EXPENSES_LIMITS.DEFAULT_CURRENCY,
): ComputedExpenseTotals {
  if (rows.length === 0) {
    return {
      currency: fallbackCurrency,
      hasMixedCurrencies: false,
      totalAmount: 0,
      totalAmountMinor: '0',
      approvedTotalAmountMinor: '0',
    };
  }

  const ordered = [...rows].sort((a, b) => {
    if (a.currency === fallbackCurrency) return -1;
    if (b.currency === fallbackCurrency) return 1;
    return a.currency.localeCompare(b.currency);
  });
  const primary = ordered[0]!;
  const totalBig = BigInt(primary.total_minor || '0');
  const approvedBig = BigInt(primary.approved_minor || '0');
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);

  return {
    currency: primary.currency,
    hasMixedCurrencies: ordered.length > 1,
    totalAmount: totalBig <= maxSafe ? Number(totalBig) : Number.MAX_SAFE_INTEGER,
    totalAmountMinor: totalBig.toString(),
    approvedTotalAmountMinor: approvedBig.toString(),
  };
}
