// RESPONSIBILITY: Pure domain helpers for revenue date windows, trend math, and BIGINT minor conversion (Rules 95, 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { REV_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-constants/admin-finance-revenue-report.constants';
import { RevenueReportInvalidRangeException } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-exceptions/admin-finance-revenue-report.exceptions';

import type {
  RevenueDateWindow,
  RevenueTrendDirection,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

function addDays(dateStr: string, delta: number): string {
  const dt = new Date(`${dateStr}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

export function buildRevenueDateWindow(from: string, to: string, timezone: string): RevenueDateWindow {
  if (!isValidIsoDate(from) || !isValidIsoDate(to) || from > to) {
    throw new RevenueReportInvalidRangeException();
  }
  const spanDays = Math.floor((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
  if (spanDays <= 0 || spanDays > REV_REPORT_DEFAULTS.MAX_RANGE_DAYS) {
    throw new RevenueReportInvalidRangeException();
  }
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(spanDays - 1));
  return { from, to, fromMonth: from.slice(0, 7), toMonth: to.slice(0, 7), prevFrom, prevTo, timezone };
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

export function computeRevenueTrend(current: bigint, previous: bigint): { trend: RevenueTrendDirection; trendPercent: number } {
  if (current === previous) return { trend: 'FLAT', trendPercent: 0 };
  const trend: RevenueTrendDirection = current > previous ? 'UP' : 'DOWN';
  if (previous <= 0n) return { trend, trendPercent: current > 0n ? 100 : -100 };
  const pct = Math.round(((Number(current - previous) / Number(previous)) * 1000)) / 10;
  return { trend, trendPercent: pct };
}
