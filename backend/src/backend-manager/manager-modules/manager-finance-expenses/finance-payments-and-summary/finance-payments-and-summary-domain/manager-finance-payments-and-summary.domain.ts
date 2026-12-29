// RESPONSIBILITY: Pure domain helpers for finance enum bridges, tenant-TZ ranges, CSV safety, and overdue days (Rules 21, 71, 89, 95).
// FLOW: Repositories/Services/Mappers -> pure helpers (zero ORM imports).

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import type {
  FinanceFePaymentMethod,
  FinanceFePaymentStatus,
  FinanceRangePreset,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';
import type {
  DbPaymentMethod,
  DbPaymentStatus,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

const DB_TO_FE_METHOD: Record<DbPaymentMethod, FinanceFePaymentMethod> = {
  CASH: 'Cash', UPI: 'UPI', CARD: 'Card', BANK_TRANSFER: 'NetBanking', ONLINE_GATEWAY: 'NetBanking', CHEQUE: 'Cheque',
};
const FE_TO_DB_METHODS: Record<FinanceFePaymentMethod, DbPaymentMethod[]> = {
  Cash: ['CASH'], UPI: ['UPI'], Card: ['CARD'], NetBanking: ['BANK_TRANSFER', 'ONLINE_GATEWAY'], Cheque: ['CHEQUE'], Other: [],
};
const FE_TO_DB_STATUSES: Record<FinanceFePaymentStatus, DbPaymentStatus[]> = {
  PAID: ['PAID', 'COMPLETED', 'SETTLED'], PENDING: ['PENDING'], DUE: ['PENDING', 'PARTIAL'], PARTIAL: ['PARTIAL'], REFUNDED: ['REFUNDED', 'REVERSED'],
};

/** Maps DB payment method enum to FE wire display value. */
export function mapDbMethodToFe(method: DbPaymentMethod): FinanceFePaymentMethod {
  return DB_TO_FE_METHOD[method] ?? 'Other';
}

/** Expands FE method filter into exact DB enum labels (`Other` -> empty array). */
export function mapFeMethodToDbList(method: FinanceFePaymentMethod): DbPaymentMethod[] {
  return FE_TO_DB_METHODS[method];
}

/** Maps DB payment status enum to FE wire status value. */
export function mapDbStatusToFe(status: DbPaymentStatus): FinanceFePaymentStatus {
  if (status === 'PAID' || status === 'COMPLETED' || status === 'SETTLED') return 'PAID';
  if (status === 'PARTIAL') return 'PARTIAL';
  if (status === 'REFUNDED' || status === 'REVERSED') return 'REFUNDED';
  return 'PENDING';
}

/** Expands FE status filter into exact DB enum labels. */
export function mapFeStatusToDbList(status: FinanceFePaymentStatus): DbPaymentStatus[] {
  return FE_TO_DB_STATUSES[status];
}

/** Escapes PostgreSQL LIKE/ILIKE metacharacters preventing wildcard injection. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Converts SQL BIGINT/numeric values safely to integer minor units. */
export function toSafeInt(value: number | string | null | undefined): number {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? Math.trunc(num) : 0;
}

/** Shifts YYYY-MM-DD's year-month by delta months and returns YYYY-MM. */
export function shiftMonthPrefix(dateStr: string, deltaMonths: number): string {
  const dt = new Date(Date.UTC(Number(dateStr.slice(0, 4)), Number(dateStr.slice(5, 7)) - 1 + deltaMonths, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Computes non-negative overdue days between civil YYYY-MM-DD dueDate and tenant todayDate. */
export function computeDaysOverdue(dueDate: string, todayDate: string): number {
  const dueMs = Date.parse(`${dueDate.slice(0, 10)}T00:00:00.000Z`);
  const todayMs = Date.parse(`${todayDate.slice(0, 10)}T00:00:00.000Z`);
  if (!Number.isFinite(dueMs) || !Number.isFinite(todayMs) || todayMs <= dueMs) return 0;
  return Math.floor((todayMs - dueMs) / 86_400_000);
}

/** Validates YYYY-MM-DD syntax and real Gregorian calendar date existence (rejects 2026-02-31). */
export function isValidFinanceCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** Resolves optional inclusive civil-date range bounds in tenant IANA timezone. */
export function resolveFinanceDateRange(
  range: FinanceRangePreset,
  timezone: string,
  startDate?: string,
  endDate?: string,
  now: Date = new Date(),
): { from?: string; to?: string; invalid?: boolean } {
  if (range === 'all') return {};
  if (range === 'custom') {
    return !startDate || !endDate || !isValidFinanceCivilDate(startDate) || !isValidFinanceCivilDate(endDate) || startDate > endDate
      ? { invalid: true }
      : { from: startDate, to: endDate };
  }
  const today = formatDateInTimezone(now, timezone);
  const ym = today.slice(0, 7);
  const lastDay = (p: string): string => `${p}-${String(new Date(Date.UTC(Number(p.slice(0, 4)), Number(p.slice(5, 7)), 0)).getUTCDate()).padStart(2, '0')}`;
  if (range === 'this_month' || range === 'monthly') return { from: `${ym}-01`, to: lastDay(ym) };
  if (range === 'last_month') {
    const prev = shiftMonthPrefix(today, -1);
    return { from: `${prev}-01`, to: lastDay(prev) };
  }
  if (range === 'last_3_months') return { from: `${shiftMonthPrefix(today, -2)}-01`, to: lastDay(ym) };
  if (range === 'last_6_months') return { from: `${shiftMonthPrefix(today, -5)}-01`, to: lastDay(ym) };
  return { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` };
}

/** Neutralizes spreadsheet formula injection (CWE-1236) and escapes RFC-4180 quotes. */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[\s]*[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
