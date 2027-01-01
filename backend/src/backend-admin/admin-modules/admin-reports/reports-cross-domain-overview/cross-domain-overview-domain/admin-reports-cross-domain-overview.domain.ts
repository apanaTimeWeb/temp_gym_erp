// RESPONSIBILITY: Pure domain helpers for tenant-TZ multi-month windows, peak labels, and BIGINT safe conversion.
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { CROSS_DOMAIN_DEFAULTS } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';

import type { CrossDomainWindow } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';

function fmtDate(year: number, monthIdx: number, day: number): string {
  return new Date(Date.UTC(year, monthIdx, day)).toISOString().slice(0, 10);
}

/** Builds bounded multi-month inclusive window aligned to tenant business timezone. */
export function buildCrossDomainWindow(months: number, timezone: string, now: Date = new Date()): CrossDomainWindow {
  let tz = timezone;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = CROSS_DOMAIN_DEFAULTS.TIMEZONE;
  }
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit' }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? now.getUTCFullYear());
  const monthIdx = Number(parts.find((p) => p.type === 'month')?.value ?? now.getUTCMonth() + 1) - 1;
  const clamped = Math.max(CROSS_DOMAIN_DEFAULTS.MIN_MONTHS, Math.min(CROSS_DOMAIN_DEFAULTS.MAX_MONTHS, months));
  return {
    months: clamped,
    startDate: fmtDate(year, monthIdx - (clamped - 1), 1),
    endDate: fmtDate(year, monthIdx + 1, 0),
    currentMonthStart: fmtDate(year, monthIdx, 1),
    prevMonthStart: fmtDate(year, monthIdx - 1, 1),
    prevMonthEnd: fmtDate(year, monthIdx, 0),
    timezone: tz,
  };
}

export function normalizeBranchFilter(branchId: string | undefined): string | undefined {
  if (!branchId) return undefined;
  const trimmed = branchId.trim();
  if (!trimmed || trimmed === CROSS_DOMAIN_DEFAULTS.ALL_BRANCHES_TOKEN) return undefined;
  return trimmed;
}

export function toMinorBigInt(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return 0n;
  const raw = String(value).trim();
  return raw ? BigInt(raw) : 0n;
}

export function toSafeMinorNumber(value: bigint): number {
  const num = Number(value);
  return Number.isSafeInteger(num) ? num : 0;
}

export function formatPeakWindowLabel(hour: number | null): string {
  if (hour === null || !Number.isInteger(hour) || hour < 0 || hour > 23) return CROSS_DOMAIN_DEFAULTS.NO_PEAK_WINDOW;
  const start = `${String(hour).padStart(2, '0')}:00`;
  const end = `${String((hour + 1) % 24).padStart(2, '0')}:00`;
  return `${start}-${end}`;
}
