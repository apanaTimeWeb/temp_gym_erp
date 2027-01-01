// RESPONSIBILITY: Pure domain helpers for tenant-TZ date windows, clock parsing, duration calc, phone masking, and role normalization (zero ORM deps).
// FLOW: Services/Mappers -> pure helpers -> deterministic validated outputs.

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import {
  ATTENDANCE_LIMITS,
  ATTENDANCE_PATTERNS,
  AttendanceDateRangeFilter,
  StaffAttendanceRole,
  StaffAttendanceShift,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import {
  AttendanceInvalidDateRangeException,
  AttendanceInvalidTimeFormatException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';

import type { AttendanceDateWindow } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';

function shiftDays(civilDate: string, delta: number): string {
  const d = new Date(Date.UTC(Number(civilDate.slice(0, 4)), Number(civilDate.slice(5, 7)) - 1, Number(civilDate.slice(8, 10)) + delta));
  return d.toISOString().slice(0, 10);
}

/** Validates strict civil ISO calendar date (`YYYY-MM-DD`) rejecting Feb-30 rollover. */
export function parseCivilDate(value: string): string {
  const trimmed = value.trim();
  const m = ATTENDANCE_PATTERNS.CIVIL_DATE.exec(trimmed);
  if (!m) throw new AttendanceInvalidDateRangeException();
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new AttendanceInvalidDateRangeException();
  }
  return trimmed;
}

/** Resolves tenant-TZ date window for summary, trend, and list queries (Rule 71). */
export function resolveAttendanceDateWindow(
  now: Date,
  rawTimezone: string | null | undefined,
  range: AttendanceDateRangeFilter,
  customStart?: string,
  customEnd?: string,
): AttendanceDateWindow {
  const timezone = rawTimezone && isValidIanaTimezone(rawTimezone) ? rawTimezone : ATTENDANCE_LIMITS.DEFAULT_TIMEZONE;
  const today = formatDateInTimezone(now, timezone);
  const monthStart = `${today.slice(0, 7)}-01`;
  if (range === AttendanceDateRangeFilter.CUSTOM) {
    if (!customStart || !customEnd) throw new AttendanceInvalidDateRangeException();
    const [startDate, endDate] = [parseCivilDate(customStart), parseCivilDate(customEnd)];
    if (startDate > endDate) throw new AttendanceInvalidDateRangeException();
    return { startDate, endDate, today, monthStart, timezone };
  }
  if (range === AttendanceDateRangeFilter.YESTERDAY) { const y = shiftDays(today, -1); return { startDate: y, endDate: y, today, monthStart, timezone }; }
  if (range === AttendanceDateRangeFilter.THIS_WEEK) return { startDate: shiftDays(today, -6), endDate: today, today, monthStart, timezone };
  if (range === AttendanceDateRangeFilter.THIS_MONTH) return { startDate: monthStart, endDate: today, today, monthStart, timezone };
  if (range === AttendanceDateRangeFilter.LAST_MONTH) { const prevEnd = shiftDays(monthStart, -1); return { startDate: `${prevEnd.slice(0, 7)}-01`, endDate: prevEnd, today, monthStart, timezone }; }
  if (range === AttendanceDateRangeFilter.THIS_YEAR) return { startDate: `${today.slice(0, 4)}-01-01`, endDate: today, today, monthStart, timezone };
  return { startDate: today, endDate: today, today, monthStart, timezone };
}

/** Parses `HH:mm`, `hh:mm AM/PM`, or ISO timestamp anchored on civil `date` in tenant timezone -> UTC Date. */
export function parseAttendanceTimestamp(raw: string, civilDate: string, timezone: string): Date {
  const trimmed = raw.trim();
  if (!trimmed) throw new AttendanceInvalidTimeFormatException();
  const iso = Date.parse(trimmed);
  if (trimmed.includes('T') && Number.isFinite(iso)) return new Date(iso);
  const m = ATTENDANCE_PATTERNS.CLOCK_TIME.exec(trimmed);
  if (!m) throw new AttendanceInvalidTimeFormatException();
  let hours = Number(m[1]);
  const [minutes, ampm] = [Number(m[2]), m[3]?.toUpperCase()];
  if (ampm) {
    if (hours < 1 || hours > 12) throw new AttendanceInvalidTimeFormatException();
    hours = ampm === 'PM' ? (hours === 12 ? 12 : hours + 12) : (hours === 12 ? 0 : hours);
  } else if (hours > 23) throw new AttendanceInvalidTimeFormatException();
  const naiveUtc = Date.UTC(Number(civilDate.slice(0, 4)), Number(civilDate.slice(5, 7)) - 1, Number(civilDate.slice(8, 10)), hours, minutes, 0);
  const tzLocal = new Date(new Date(naiveUtc).toLocaleString('en-US', { timeZone: timezone }));
  const utcLocal = new Date(new Date(naiveUtc).toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(naiveUtc - (tzLocal.getTime() - utcLocal.getTime()));
}

/** Computes human-readable punch duration (`Xh Ym`, `In Progress`, or `—`). */
export function formatPunchDuration(checkIn: Date | null, checkOut: Date | null, isLeave: boolean): string {
  if (isLeave || !checkIn) return '—';
  if (!checkOut) return 'In Progress';
  const mins = Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) / 60_000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

/** Masks member phone number keeping only last 4 digits visible (Rule 35). */
export function maskMemberPhone(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length >= 4 ? `••••••${digits.slice(-4)}` : '••••';
}

/** Normalizes DB role_code / snapshot label into canonical Rule 95 StaffAttendanceRole. */
export function normalizeStaffRole(raw: string | null | undefined): StaffAttendanceRole {
  const v = (raw ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (v.includes('SENIOR') && v.includes('TRAINER')) return StaffAttendanceRole.SENIOR_TRAINER;
  if (v.includes('MANAGER')) return StaffAttendanceRole.MANAGER;
  if (v.includes('FRONT') || v.includes('RECEPTION')) return StaffAttendanceRole.FRONT_DESK;
  if (v.includes('MAINT')) return StaffAttendanceRole.MAINTENANCE;
  return StaffAttendanceRole.TRAINER;
}

/** Normalizes optional DB shift label into canonical StaffAttendanceShift. */
export function normalizeStaffShift(raw: string | null | undefined): StaffAttendanceShift {
  const v = (raw ?? '').trim().toUpperCase();
  return v.startsWith('EVENING') ? StaffAttendanceShift.EVENING : v.startsWith('GENERAL') ? StaffAttendanceShift.GENERAL : StaffAttendanceShift.MORNING;
}

/** Detects PostgreSQL unique violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
