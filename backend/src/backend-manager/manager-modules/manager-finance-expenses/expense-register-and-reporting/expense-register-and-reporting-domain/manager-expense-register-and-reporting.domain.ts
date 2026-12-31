// RESPONSIBILITY: Pure domain invariants, enum bridges, URL safety, LIKE escaping, and tenant-TZ date bounds (zero ORM imports, Rules 21, 71, 89, 95).
// FLOW: Services/Mappers -> pure helper functions.

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import type { ManagerExpenseFePaymentMode, ManagerExpenseRangePreset } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import type {
  DbExpensePaymentMode,
  DbExpenseStatus,
  WireExpenseStatus,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

const DB_TO_FE_MODE: Record<DbExpensePaymentMode, ManagerExpenseFePaymentMode> = {
  CASH: 'Cash', UPI: 'UPI', CARD: 'Card', BANK_TRANSFER: 'Bank Transfer', CHEQUE: 'Cheque', ONLINE_GATEWAY: 'NetBanking',
};
const FE_TO_DB_MODE: Partial<Record<ManagerExpenseFePaymentMode, DbExpensePaymentMode>> = {
  Cash: 'CASH', UPI: 'UPI', Card: 'CARD', 'Bank Transfer': 'BANK_TRANSFER', Cheque: 'CHEQUE', NetBanking: 'ONLINE_GATEWAY',
};

/** Maps authoritative DB status enum to FE wire enum (`APPROVED` -> `PAID`; `PENDING|DRAFT` -> `PENDING`). */
export function mapDbStatusToWire(status: DbExpenseStatus): WireExpenseStatus { return status === 'APPROVED' ? 'PAID' : 'PENDING'; }

/** Maps FE wire status to authoritative DB enum (`PAID` -> `APPROVED` per Rule 118). */
export function mapWireStatusToDb(status: WireExpenseStatus): DbExpenseStatus { return status === 'PAID' ? 'APPROVED' : 'PENDING'; }

/** Maps DB payment mode to FE display label. */
export function mapDbPaymentModeToWire(mode: DbExpensePaymentMode | null): ManagerExpenseFePaymentMode | undefined { return mode ? DB_TO_FE_MODE[mode] : undefined; }

/** Maps FE payment mode to DB CHECK enum (returns null when unsupported, e.g. `'Other'`). */
export function mapWirePaymentModeToDb(mode: ManagerExpenseFePaymentMode): DbExpensePaymentMode | null { return FE_TO_DB_MODE[mode] ?? null; }

/** Accepts strictly http:// or https:// URLs blocking javascript:/data:/ftp: schemes. */
export function isSafeHttpReceiptUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Escapes PostgreSQL LIKE/ILIKE metacharacters preventing wildcard injection. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function lastDayOfMonth(year: number, month1Based: number): string {
  const dt = new Date(Date.UTC(year, month1Based, 0));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function shiftMonth(year: number, month1Based: number, delta: number): { year: number; month: number } {
  const dt = new Date(Date.UTC(year, month1Based - 1 + delta, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

/** Returns current calendar month `[YYYY-MM-01, YYYY-MM-last]` anchored to tenant IANA timezone (Rule 71). */
export function resolveCurrentMonthBounds(timezone: string, now: Date = new Date()): { from: string; to: string } {
  const todayStr = formatDateInTimezone(now, timezone);
  const year = Number(todayStr.slice(0, 4));
  const month = Number(todayStr.slice(5, 7));
  return { from: `${year}-${pad2(month)}-01`, to: lastDayOfMonth(year, month) };
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Validates YYYY-MM-DD format and real Gregorian calendar existence (rejects 2026-02-31). */
export function isValidExpenseCivilDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** Resolves optional inclusive civil-date bounds for supported range presets in tenant timezone. */
export function resolveExpenseDateRange(
  range: ManagerExpenseRangePreset,
  timezone: string,
  startDate?: string,
  endDate?: string,
  now: Date = new Date(),
): { from?: string; to?: string; invalid?: boolean } {
  if (startDate !== undefined && !isValidExpenseCivilDate(startDate)) return { invalid: true };
  if (endDate !== undefined && !isValidExpenseCivilDate(endDate)) return { invalid: true };
  if (startDate !== undefined && endDate !== undefined && startDate > endDate) return { invalid: true };
  if (range === 'all') return {};
  if (range === 'custom') {
    if (!startDate || !endDate) {
      return { invalid: true };
    }
    return { from: startDate, to: endDate };
  }
  const todayStr = formatDateInTimezone(now, timezone);
  const year = Number(todayStr.slice(0, 4));
  const month = Number(todayStr.slice(5, 7));

  if (range === 'this_month') return resolveCurrentMonthBounds(timezone, now);
  if (range === 'last_month') {
    const prev = shiftMonth(year, month, -1);
    return { from: `${prev.year}-${pad2(prev.month)}-01`, to: lastDayOfMonth(prev.year, prev.month) };
  }
  if (range === 'last_3_months') {
    const start = shiftMonth(year, month, -2);
    return { from: `${start.year}-${pad2(start.month)}-01`, to: lastDayOfMonth(year, month) };
  }
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}
