// RESPONSIBILITY: Pure domain math, date-window, filter normalization, and PII-masking helpers (zero ORM imports, Rules 71, 89).
// FLOW: Repositories/Services/RAG Mapper -> call pure deterministic helpers.

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import {
  MANAGER_SALES_OVERVIEW_LIMITS,
  type SalesMembershipFilterCanonical,
  type SalesMembershipFilterInput,
  type SalesRangePreset,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';

import type { SalesResolvedDateRange } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';

/** Safely parses SQL numeric/bigint strings into truncated integers. */
export function toSafeInt(val: number | string | null | undefined): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/** Safely parses SQL numeric/bigint strings into non-negative integers. */
export function toNonNegInt(val: number | string | null | undefined): number {
  return Math.max(0, toSafeInt(val));
}

/** Shifts a YYYY-MM-DD date string's month by deltaMonths and returns YYYY-MM. */
export function shiftMonthPrefix(dateStr: string, deltaMonths: number): string {
  const dt = new Date(Date.UTC(Number(dateStr.slice(0, 4)), Number(dateStr.slice(5, 7)) - 1 + deltaMonths, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Adds signed calendar days to a YYYY-MM-DD string in UTC without local TZ drift. */
export function addDaysIso(dateStr: string, days: number): string {
  const dt = new Date(Date.UTC(Number(dateStr.slice(0, 4)), Number(dateStr.slice(5, 7)) - 1, Number(dateStr.slice(8, 10)) + days));
  return dt.toISOString().slice(0, 10);
}

/** Generates inclusive ascending YYYY-MM bucket labels between two YYYY-MM-DD bounds (capped). */
export function buildMonthSeries(from: string, to: string): string[] {
  const months: string[] = [];
  let cursor = `${from.slice(0, 7)}-01`;
  const endYm = to.slice(0, 7);
  while (cursor.slice(0, 7) <= endYm && months.length < MANAGER_SALES_OVERVIEW_LIMITS.MAX_MONTHS_WINDOW) {
    months.push(cursor.slice(0, 7));
    cursor = `${shiftMonthPrefix(cursor, 1)}-01`;
  }
  return months;
}

/** Validates a strict YYYY-MM-DD calendar date (rejects impossible dates like 2026-02-31). */
export function isValidSalesCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Resolves inclusive civil-date bounds anchored to tenant IANA timezone (Rule 71). */
export function resolveSalesDateRange(
  range: SalesRangePreset, timezone: string, startDate?: string, endDate?: string,
  now: Date = new Date(), defaultMonthsWindow?: number,
): SalesResolvedDateRange {
  const todayDate = formatDateInTimezone(now, timezone);
  if (range === 'custom') {
    if (!startDate || !endDate || !isValidSalesCivilDate(startDate) || !isValidSalesCivilDate(endDate) || startDate > endDate) {
      return { from: todayDate, to: todayDate, todayDate, invalid: true };
    }
    return { from: startDate, to: endDate, todayDate };
  }
  const ym = todayDate.slice(0, 7);
  const lastDay = (p: string): string =>
    `${p}-${String(new Date(Date.UTC(Number(p.slice(0, 4)), Number(p.slice(5, 7)), 0)).getUTCDate()).padStart(2, '0')}`;
  if (range === 'last_month') { const prev = shiftMonthPrefix(todayDate, -1); return { from: `${prev}-01`, to: lastDay(prev), todayDate }; }
  if (range === 'last_3_months') return { from: `${shiftMonthPrefix(todayDate, -2)}-01`, to: lastDay(ym), todayDate };
  if (range === 'last_6_months') return { from: `${shiftMonthPrefix(todayDate, -5)}-01`, to: lastDay(ym), todayDate };
  if (range === 'this_year') return { from: `${todayDate.slice(0, 4)}-01-01`, to: `${todayDate.slice(0, 4)}-12-31`, todayDate };
  if (defaultMonthsWindow && defaultMonthsWindow > 1) return { from: `${shiftMonthPrefix(todayDate, -(defaultMonthsWindow - 1))}-01`, to: lastDay(ym), todayDate };
  return { from: `${ym}-01`, to: lastDay(ym), todayDate };
}

/** Normalizes FE label/slug membership filters into canonical uppercase tokens. */
export function normalizeMembershipFilter(raw?: SalesMembershipFilterInput | string): SalesMembershipFilterCanonical {
  const key = (raw ?? '').trim().toLowerCase().replaceAll(' ', '-');
  if (key === 'active') return 'ACTIVE';
  if (key === 'expiring-soon') return 'EXPIRING_SOON';
  if (key === 'expired') return 'EXPIRED';
  return 'ALL';
}

/** Escapes PostgreSQL LIKE/ILIKE wildcards to prevent wildcard injection. */
export function escapeLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Formats ISO date/timestamp value safely to YYYY-MM-DD (empty string when null). */
export function toIsoDate(val: string | Date | null | undefined): string {
  if (!val) return '';
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}
/** Formats Date/string timestamp safely to ISO-8601 string. */
export function toIsoTimestamp(val: string | Date | null | undefined): string {
  if (!val) return new Date(0).toISOString();
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? new Date(0).toISOString() : val.toISOString();
  const parsed = Date.parse(val);
  return Number.isNaN(parsed) ? new Date(0).toISOString() : new Date(parsed).toISOString();
}
/** Masks member phone numbers for RAG/AI Markdown output (Rule 53). */
export function maskPhoneForRag(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length < 4 ? (digits ? '****' : '—') : `******${digits.slice(-4)}`;
}
/** Masks member email addresses for RAG/AI Markdown output (Rule 53). */
export function maskEmailForRag(email: string | null | undefined): string {
  if (!email || !email.includes('@')) return email ? '***' : '—';
  const [local, domain] = email.split('@');
  return `${local ? local.slice(0, 1) : '*'}***@${domain ?? '***'}`;
}
