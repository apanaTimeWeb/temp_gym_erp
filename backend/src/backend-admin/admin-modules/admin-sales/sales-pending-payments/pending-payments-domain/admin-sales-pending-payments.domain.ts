// RESPONSIBILITY: Pure domain helpers for tenant-TZ windows, branch filter, LIKE escaping, billing cycle, and Rule 35 PII masking.
// FLOW: QueryService / Mapper -> pure helpers (zero ORM deps).

import { SALES_PENDING_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-constants/admin-sales-pending-payments.constants';
import { SalesPendingInvalidRangeException } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-exceptions/admin-sales-pending-payments.exceptions';

import type {
  SalesPendingRange,
  SalesPendingWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-types/admin-sales-pending-payments.types';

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

function resolveToday(timezone: string, now: Date): { year: number; month: number; day: number; iso: string; safeTz: string } {
  const safeTz = (() => {
    try {
      Intl.DateTimeFormat('en-CA', { timeZone: timezone });
      return timezone;
    } catch {
      return SALES_PENDING_DEFAULTS.TIMEZONE;
    }
  })();
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: safeTz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const pick = (t: string): number => Number(parts.find((p) => p.type === t)?.value ?? '1');
  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  return { year, month, day, iso: fmtDate(year, month, day), safeTz };
}

export function buildSalesPendingWindow(
  input: { range?: SalesPendingRange; startDate?: string; endDate?: string },
  timezone: string,
  now: Date = new Date(),
): SalesPendingWindow {
  const today = resolveToday(timezone, now);
  const safeTz = today.safeTz;
  const range: SalesPendingRange = input.range ?? SALES_PENDING_DEFAULTS.DEFAULT_RANGE;
  if (range === 'custom') {
    if (!isValidIsoDate(input.startDate) || !isValidIsoDate(input.endDate) || input.startDate > input.endDate) {
      throw new SalesPendingInvalidRangeException();
    }
    const span = Math.floor((Date.parse(`${input.endDate}T00:00:00.000Z`) - Date.parse(`${input.startDate}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
    if (span <= 0 || span > SALES_PENDING_DEFAULTS.MAX_RANGE_DAYS) {
      throw new SalesPendingInvalidRangeException();
    }
    return { range, startDate: input.startDate, endDate: input.endDate, todayInTz: today.iso, timezone: safeTz };
  }
  if (range === 'last_month') {
    const dt = new Date(Date.UTC(today.year, today.month - 2, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    return { range, startDate: fmtDate(y, m, 1), endDate: fmtDate(y, m, lastDay(y, m)), todayInTz: today.iso, timezone: safeTz };
  }
  if (range === 'last_3_months') {
    const s = new Date(Date.UTC(today.year, today.month - 3, 1));
    return { range, startDate: fmtDate(s.getUTCFullYear(), s.getUTCMonth() + 1, 1), endDate: fmtDate(today.year, today.month, lastDay(today.year, today.month)), todayInTz: today.iso, timezone: safeTz };
  }
  if (range === 'last_6_months') {
    const s = new Date(Date.UTC(today.year, today.month - 6, 1));
    return { range, startDate: fmtDate(s.getUTCFullYear(), s.getUTCMonth() + 1, 1), endDate: fmtDate(today.year, today.month, lastDay(today.year, today.month)), todayInTz: today.iso, timezone: safeTz };
  }
  if (range === 'this_year' || range === 'yearly') {
    return { range, startDate: fmtDate(today.year, 1, 1), endDate: fmtDate(today.year, 12, 31), todayInTz: today.iso, timezone: safeTz };
  }
  return { range, startDate: fmtDate(today.year, today.month, 1), endDate: fmtDate(today.year, today.month, lastDay(today.year, today.month)), todayInTz: today.iso, timezone: safeTz };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  const trimmed = branchId?.trim();
  if (!trimmed || trimmed === SALES_PENDING_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
}

export function escapeIlikePattern(search: string | undefined): string | undefined {
  const trimmed = search?.trim();
  if (!trimmed) return undefined;
  return `%${trimmed.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

export function maskEmail(email: string | null | undefined): string {
  const raw = email?.trim();
  if (!raw || !raw.includes('@')) return '';
  const [local, domain] = raw.split('@');
  if (!local || !domain) return '';
  return `${local[0]}***@${domain}`;
}

export function maskPhone(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return `${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

export function deriveBillingCycle(startDate: string, expiryDate: string): string {
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${expiryDate}T00:00:00.000Z`);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) return 'CUSTOM';
  const days = Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
  if (days <= 35) return 'MONTHLY';
  if (days <= 100) return 'QUARTERLY';
  if (days <= 200) return 'SEMI_ANNUAL';
  if (days <= 380) return 'ANNUAL';
  return 'CUSTOM';
}
