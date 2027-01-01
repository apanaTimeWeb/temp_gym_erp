// RESPONSIBILITY: Pure domain helpers for tenant-timezone windows, custom range guards, rates, severity/trend enums, and BIGINT minor math (Rules 95, 109, 118).
// FLOW: QueryService & Mapper -> pure helpers (zero ORM deps).

import { DASHBOARD_LIMITS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';
import { DashboardInvalidRangeException } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions';

import type { DashboardRange } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';
import type {
  DashboardAlertSeverity,
  DashboardTrendDirection,
  ResolvedDashboardWindow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function formatDateInTimezone(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function addDaysUtc(dateStr: string, delta: number): string {
  const dt = new Date(`${dateStr}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function firstOfMonthUtc(dateStr: string, monthOffset: number): string {
  const [y, m] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1 + monthOffset, 1));
  return dt.toISOString().slice(0, 10);
}

function lastOfMonthUtc(dateStr: string, monthOffset: number): string {
  const [y, m] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) + monthOffset, 0));
  return dt.toISOString().slice(0, 10);
}

function diffDaysInclusive(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00.000Z`);
  const end = Date.parse(`${endDate}T00:00:00.000Z`);
  return Math.floor((end - start) / MS_PER_DAY) + 1;
}

export function resolveDashboardWindow(
  range: DashboardRange,
  timezone: string,
  customStart?: string,
  customEnd?: string,
  now: Date = new Date(),
): ResolvedDashboardWindow {
  const todayDate = formatDateInTimezone(now, timezone);
  const year = todayDate.slice(0, 4);
  let startDate: string;
  let endDate: string;
  let trendMonths = 6;

  switch (range) {
    case 'this_month':
    case 'monthly':
      startDate = firstOfMonthUtc(todayDate, 0);
      endDate = lastOfMonthUtc(todayDate, 0);
      trendMonths = range === 'monthly' ? 12 : 6;
      break;
    case 'last_month':
      startDate = firstOfMonthUtc(todayDate, -1);
      endDate = lastOfMonthUtc(todayDate, -1);
      trendMonths = 6;
      break;
    case 'last_3_months':
      startDate = firstOfMonthUtc(todayDate, -2);
      endDate = lastOfMonthUtc(todayDate, 0);
      trendMonths = 3;
      break;
    case 'last_6_months':
      startDate = firstOfMonthUtc(todayDate, -5);
      endDate = lastOfMonthUtc(todayDate, 0);
      trendMonths = 6;
      break;
    case 'this_year':
    case 'yearly':
      startDate = `${year}-01-01`;
      endDate = `${year}-12-31`;
      trendMonths = 12;
      break;
    case 'custom': {
      if (!isValidIsoDate(customStart) || !isValidIsoDate(customEnd) || customStart > customEnd) {
        throw new DashboardInvalidRangeException();
      }
      const span = diffDaysInclusive(customStart, customEnd);
      if (span <= 0 || span > DASHBOARD_LIMITS.MAX_CUSTOM_RANGE_DAYS) {
        throw new DashboardInvalidRangeException();
      }
      startDate = customStart;
      endDate = customEnd;
      trendMonths = Math.min(12, Math.max(1, Math.ceil(span / 30)));
      break;
    }
    default:
      throw new DashboardInvalidRangeException();
  }

  const spanDays = diffDaysInclusive(startDate, endDate);
  const prevEndDate = addDaysUtc(startDate, -1);
  const prevStartDate = addDaysUtc(prevEndDate, -(spanDays - 1));
  return { range, startDate, endDate, prevStartDate, prevEndDate, todayDate, trendMonths, timezone };
}

export function toBigIntMinor(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return 0n;
  const raw = String(value).trim();
  return raw ? BigInt(raw) : 0n;
}

export function toSafeMinorNumber(value: bigint): number {
  const num = Number(value);
  return Number.isSafeInteger(num) ? num : 0;
}

export function computeRatePercent(numerator: number, denominator: number): number {
  if (denominator <= 0 || numerator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function deriveTrendDirection(currentMinor: bigint, previousMinor: bigint): DashboardTrendDirection {
  if (currentMinor > previousMinor) return 'UP';
  if (currentMinor < previousMinor) return 'DOWN';
  return 'FLAT';
}

export function mapAlertSeverity(rawSeverity: string): DashboardAlertSeverity {
  const upper = rawSeverity.trim().toUpperCase();
  if (upper === 'CRITICAL' || upper === 'HIGH') return 'HIGH';
  if (upper === 'WARNING' || upper === 'MEDIUM') return 'MEDIUM';
  return 'LOW';
}
