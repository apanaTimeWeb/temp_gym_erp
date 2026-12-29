// RESPONSIBILITY: Pure domain helpers for tenant-TZ date windows, branch filter, LIKE escaping, and phone masking.
// FLOW: QueryService / Mapper -> pure helpers (zero ORM deps).

import { SALES_STORE_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';
import { SalesStoreInvalidRangeException } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-exceptions/admin-sales-store-sales.exceptions';

import type {
  SalesStoreRange,
  SalesStoreWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

function fmtDate(year: number, month1: number, day: number): string {
  return new Date(Date.UTC(year, month1 - 1, day)).toISOString().slice(0, 10);
}

function lastDay(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

function resolveSafeTimezone(timezone: string): string {
  try {
    Intl.DateTimeFormat('en-CA', { timeZone: timezone });
    return timezone;
  } catch {
    return SALES_STORE_DEFAULTS.TIMEZONE;
  }
}

function resolveToday(timezone: string, now: Date): { year: number; month: number; day: number; safeTz: string } {
  const safeTz = resolveSafeTimezone(timezone);
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: safeTz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const pick = (t: string): number => Number(parts.find((p) => p.type === t)?.value ?? '1');
  return { year: pick('year'), month: pick('month'), day: pick('day'), safeTz };
}

export function buildSalesStoreWindow(
  input: { range?: SalesStoreRange; startDate?: string; endDate?: string },
  timezone: string,
  now: Date = new Date(),
): SalesStoreWindow {
  const safeTz = resolveSafeTimezone(timezone);
  const range: SalesStoreRange = input.range ?? SALES_STORE_DEFAULTS.DEFAULT_RANGE;
  if (range === 'custom') {
    if (!isValidIsoDate(input.startDate) || !isValidIsoDate(input.endDate) || input.startDate > input.endDate) {
      throw new SalesStoreInvalidRangeException();
    }
    const span = Math.floor((Date.parse(`${input.endDate}T00:00:00.000Z`) - Date.parse(`${input.startDate}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
    if (span <= 0 || span > SALES_STORE_DEFAULTS.MAX_RANGE_DAYS) {
      throw new SalesStoreInvalidRangeException();
    }
    return { range, startDate: input.startDate, endDate: input.endDate, timezone: safeTz };
  }
  const today = resolveToday(safeTz, now);
  if (range === 'last_month') {
    const dt = new Date(Date.UTC(today.year, today.month - 2, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    return { range, startDate: fmtDate(y, m, 1), endDate: fmtDate(y, m, lastDay(y, m)), timezone: safeTz };
  }
  if (range === 'last_3_months') {
    const s = new Date(Date.UTC(today.year, today.month - 3, 1));
    return { range, startDate: fmtDate(s.getUTCFullYear(), s.getUTCMonth() + 1, 1), endDate: fmtDate(today.year, today.month, lastDay(today.year, today.month)), timezone: safeTz };
  }
  if (range === 'last_6_months') {
    const s = new Date(Date.UTC(today.year, today.month - 6, 1));
    return { range, startDate: fmtDate(s.getUTCFullYear(), s.getUTCMonth() + 1, 1), endDate: fmtDate(today.year, today.month, lastDay(today.year, today.month)), timezone: safeTz };
  }
  if (range === 'this_year' || range === 'yearly') {
    return { range, startDate: fmtDate(today.year, 1, 1), endDate: fmtDate(today.year, 12, 31), timezone: safeTz };
  }
  return { range, startDate: fmtDate(today.year, today.month, 1), endDate: fmtDate(today.year, today.month, lastDay(today.year, today.month)), timezone: safeTz };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  const trimmed = branchId?.trim();
  if (!trimmed || trimmed === SALES_STORE_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
}

export function escapeIlikePattern(search: string | undefined): string | undefined {
  const trimmed = search?.trim();
  if (!trimmed) return undefined;
  return `%${trimmed.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

export function maskPhone(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return `${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}
