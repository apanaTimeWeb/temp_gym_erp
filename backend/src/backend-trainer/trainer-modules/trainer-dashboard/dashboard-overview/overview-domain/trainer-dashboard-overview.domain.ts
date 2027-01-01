// RESPONSIBILITY: Pure ORM-free domain logic for tenant-TZ date windows, DOW, and completion rate math (Rules 71, 89).
// FLOW: QueryService / Mapper -> pure helpers (zero DB or NestJS imports).

import { TRAINER_DASHBOARD_DEFAULT_TIMEZONE } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-constants/trainer-dashboard-overview.constants';
import { TrainerDashboardInvalidDateRangeException } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-exceptions/trainer-dashboard-overview.exceptions';

import type { DashboardDateWindow } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Formats a Date into civil YYYY-MM-DD in the tenant IANA timezone (Rule 71). */
export function getDashboardLocalDate(now: Date, timeZone?: string | null): string {
  const tz = timeZone?.trim() || TRAINER_DASHBOARD_DEFAULT_TIMEZONE;
  const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: tz }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: TRAINER_DASHBOARD_DEFAULT_TIMEZONE }).format(now);
  }
}

/** Shifts a YYYY-MM-DD civil date by deltaDays without DST drift. */
export function shiftDashboardDate(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/** Validates civil YYYY-MM-DD format strictly. */
export function assertDashboardDate(raw: string): string {
  const trimmed = raw.trim();
  if (!ISO_DATE_RE.test(trimmed)) throw new TrainerDashboardInvalidDateRangeException('Date must be in YYYY-MM-DD format.');
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new TrainerDashboardInvalidDateRangeException('Date is not a valid calendar day.');
  }
  return trimmed;
}

/** Resolves inclusive [startDate, endDate] window for range preset or custom ISO dates. */
export function resolveDashboardDateWindow(
  range: string | undefined,
  startRaw: string | undefined,
  endRaw: string | undefined,
  now: Date,
  timeZone?: string | null,
): DashboardDateWindow {
  const today = getDashboardLocalDate(now, timeZone);
  const todayDow = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  const normalized = (range ?? 'this_month').toLowerCase();
  if (startRaw || endRaw || normalized === 'custom') {
    const startDate = startRaw ? assertDashboardDate(startRaw) : `${today.slice(0, 7)}-01`;
    const endDate = endRaw ? assertDashboardDate(endRaw) : today;
    if (endDate < startDate) throw new TrainerDashboardInvalidDateRangeException();
    return { today, todayDow, startDate, endDate };
  }
  if (normalized === 'today') return { today, todayDow, startDate: today, endDate: today };
  if (normalized === 'yesterday') {
    const y = shiftDashboardDate(today, -1);
    return { today, todayDow, startDate: y, endDate: y };
  }
  if (normalized === 'last_7_days') return { today, todayDow, startDate: shiftDashboardDate(today, -6), endDate: today };
  if (normalized === 'last_30_days') return { today, todayDow, startDate: shiftDashboardDate(today, -29), endDate: today };
  if (normalized === 'last_month') {
    const firstThisMonth = new Date(`${today.slice(0, 7)}-01T00:00:00.000Z`);
    const lastPrev = new Date(firstThisMonth.getTime() - 86_400_000).toISOString().slice(0, 10);
    return { today, todayDow, startDate: `${lastPrev.slice(0, 7)}-01`, endDate: lastPrev };
  }
  return { today, todayDow, startDate: `${today.slice(0, 7)}-01`, endDate: today };
}

/** Computes rounded integer completion rate percentage (0 when denominator is 0 — no NaN/fake rate). */
export function computeCompletionRate(completed: number, pending: number): number {
  const denom = Math.max(0, completed) + Math.max(0, pending);
  return denom === 0 ? 0 : Math.round((Math.max(0, completed) / denom) * 100);
}

/** Formats civil date column or Date instance safely to YYYY-MM-DD. */
export function formatDashboardDate(value: string | Date | null): string {
  if (!value) return '';
  return typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}

/** Formats a timestamp into HH:mm in tenant timezone for upcoming session slots. */
export function formatDashboardTime(value: string | Date, timeZone?: string | null): string {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return '00:00';
  const tz = timeZone?.trim() || TRAINER_DASHBOARD_DEFAULT_TIMEZONE;
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(parsed);
  } catch {
    return parsed.toISOString().slice(11, 16);
  }
}
