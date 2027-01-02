// RESPONSIBILITY: Pure domain helpers for tenant-TZ windows, enum parity, timestamp parsing, duration & PII phone masking (Zero ORM imports).
import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import {
  ATTENDANCE_LIMITS,
  ATTENDANCE_PATTERNS,
  type DbAttendanceStatus,
  type DbCheckInMethod,
  type DbSessionType,
  type WireAttendanceStatus,
  type WireCheckInMethod,
  type WireMemberStatus,
  type WireSessionType,
  type WireStaffStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';
import {
  AttendanceInvalidDateException,
  AttendanceInvalidTimeException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-exceptions/manager-attendance-tracking.exceptions';

import type { AttendanceDateWindow } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';

function shiftDays(civilDate: string, delta: number): string {
  const d = new Date(Date.UTC(Number(civilDate.slice(0, 4)), Number(civilDate.slice(5, 7)) - 1, Number(civilDate.slice(8, 10)) + delta));
  return d.toISOString().slice(0, 10);
}

export const trimStr = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
export const normalizeUpperOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  return upper === '' || upper === 'ALL' ? undefined : upper;
};

/** Validates strict civil YYYY-MM-DD rejecting calendar rollover like Feb 30. */
export function parseCivilDate(value: string): string {
  const trimmed = value.trim();
  const m = ATTENDANCE_PATTERNS.CIVIL_DATE.exec(trimmed);
  if (!m) throw new AttendanceInvalidDateException();
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) throw new AttendanceInvalidDateException();
  return trimmed;
}

/** Resolves tenant-TZ date window matching FE preset ranges (Rule 71). */
export function resolveRangeWindow(now: Date, rawTz: string | null | undefined, range?: string): AttendanceDateWindow {
  const timezone = rawTz && isValidIanaTimezone(rawTz) ? rawTz : ATTENDANCE_LIMITS.DEFAULT_TIMEZONE;
  const today = formatDateInTimezone(now, timezone);
  const monthStart = `${today.slice(0, 7)}-01`;
  const key = (range ?? 'today').trim().toLowerCase();
  if (key === 'yesterday') { const y = shiftDays(today, -1); return { startDate: y, endDate: y, timezone }; }
  if (key === 'this_week') return { startDate: shiftDays(today, -6), endDate: today, timezone };
  if (key === 'this_month') return { startDate: monthStart, endDate: today, timezone };
  if (key === 'last_month') { const prevEnd = shiftDays(monthStart, -1); return { startDate: `${prevEnd.slice(0, 7)}-01`, endDate: prevEnd, timezone }; }
  if (key === 'last_3_months') return { startDate: shiftDays(today, -90), endDate: today, timezone };
  if (key === 'this_year') return { startDate: `${today.slice(0, 4)}-01-01`, endDate: today, timezone };
  return { startDate: today, endDate: today, timezone };
}

/** Parses ISO timestamp or HH:mm anchored on civil date in tenant timezone -> UTC Date. */
export function parseCheckInTimestamp(raw: string, civilDate: string, timezone: string): Date {
  const trimmed = raw.trim();
  if (!trimmed) throw new AttendanceInvalidTimeException();
  if (trimmed.includes('T')) {
    const ms = Date.parse(trimmed);
    if (!Number.isFinite(ms)) throw new AttendanceInvalidTimeException();
    return new Date(ms);
  }
  const m = ATTENDANCE_PATTERNS.CLOCK_TIME.exec(trimmed);
  if (!m) throw new AttendanceInvalidTimeException();
  let h = Number(m[1]);
  const [min, ampm] = [Number(m[2]), m[3]?.toUpperCase()];
  if (min > 59) throw new AttendanceInvalidTimeException();
  if (ampm) { if (h < 1 || h > 12) throw new AttendanceInvalidTimeException(); h = ampm === 'PM' ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h); }
  else if (h > 23) throw new AttendanceInvalidTimeException();
  const naiveUtc = Date.UTC(Number(civilDate.slice(0, 4)), Number(civilDate.slice(5, 7)) - 1, Number(civilDate.slice(8, 10)), h, min, 0);
  const tzLocal = new Date(new Date(naiveUtc).toLocaleString('en-US', { timeZone: timezone }));
  const utcLocal = new Date(new Date(naiveUtc).toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(naiveUtc - (tzLocal.getTime() - utcLocal.getTime()));
}

export function normalizeStatusToDb(raw: string | undefined): DbAttendanceStatus | undefined {
  if (!raw) return undefined;
  const u = raw.trim().toUpperCase();
  if (u === 'LEAVE' || u === 'ON_LEAVE') return 'ON_LEAVE';
  if (u === 'HALF_DAY') return 'HALF_DAY';
  if (u === 'ABSENT') return 'ABSENT';
  if (u === 'LATE') return 'LATE';
  return u === 'PRESENT' ? 'PRESENT' : undefined;
}
export const toWireStatus = (s: DbAttendanceStatus): WireAttendanceStatus => (s === 'ON_LEAVE' ? 'LEAVE' : s === 'HALF_DAY' ? 'HALF_DAY' : s === 'ABSENT' ? 'ABSENT' : s === 'LATE' ? 'LATE' : 'PRESENT');
export const toWireSession = (s: DbSessionType | null): WireSessionType | undefined => (s === 'PT' ? 'PT' : s === 'CLASS' ? 'Class' : s === 'GENERAL' ? 'General' : undefined);
export const toWireMethod = (m: DbCheckInMethod | null): WireCheckInMethod | undefined => (m === 'QR' ? 'QR' : m === 'BIOMETRIC' ? 'Biometric' : m === 'MANUAL' ? 'Manual' : undefined);
export const toDbSession = (s: string | undefined): DbSessionType | null => (!s ? null : s.toUpperCase() === 'PT' ? 'PT' : s.toUpperCase() === 'CLASS' ? 'CLASS' : 'GENERAL');
export const toDbMethod = (m: string | undefined): DbCheckInMethod => (!m ? 'MANUAL' : m.toUpperCase() === 'QR' ? 'QR' : m.toUpperCase() === 'BIOMETRIC' ? 'BIOMETRIC' : 'MANUAL');
export const toWireMemberStatus = (s: string): WireMemberStatus =>
  s === 'FROZEN' ? 'FROZEN' : s === 'EXPIRED' ? 'EXPIRED' : s === 'BLACKLISTED' ? 'BANNED' : s === 'INACTIVE' ? 'SUSPENDED' : 'ACTIVE';
export const toWireStaffStatus = (s: string): WireStaffStatus => (s === 'ON_LEAVE' ? 'ON_LEAVE' : s === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE');
export const maskPhone = (phone: string | null | undefined): string => {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length >= 4 ? `••••••${digits.slice(-4)}` : '••••';
};
export const computeDurationMinutes = (inAt: Date | null, outAt: Date | null): number | undefined =>
  inAt && outAt ? Math.max(0, Math.round((outAt.getTime() - inAt.getTime()) / 60_000)) : undefined;
export const formatCivilDate = (val: string | Date): string =>
  typeof val === 'string' ? (/^(\d{4}-\d{2}-\d{2})/.exec(val.trim())?.[1] ?? val.trim()) : val.toISOString().slice(0, 10);
export const getPgErrorCode = (err: unknown): string | undefined => {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return typeof e.code === 'string' ? e.code : typeof e.driverError?.code === 'string' ? e.driverError.code : undefined;
};
