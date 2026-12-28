// RESPONSIBILITY: Pure ORM-free domain logic for timezone date bounds, timestamps, masking, sessionType mapping, and duration math (Rules 35, 71, 89, 95).
// FLOW: Services/Mappers -> pure helpers (zero DB or NestJS imports).

import {
  MEMBER_ATTENDANCE_DEFAULT_TIMEZONE,
  MEMBER_ATTENDANCE_METHOD_LABELS,
  MEMBER_ATTENDANCE_SESSION_TO_DB,
  MEMBER_ATTENDANCE_SESSION_TO_WIRE,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import {
  MemberAttendanceInvalidPayloadException,
  MemberAttendanceInvalidTimeRangeException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-exceptions/trainer-operations-member-attendance.exceptions';

import type {
  MemberAttendanceDateFilter,
  MemberAttendanceDbMethod,
  MemberAttendanceDbSessionType,
  MemberAttendanceWireSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import type { MemberAttendanceDateBounds } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

/** Formats a Date into YYYY-MM-DD in the tenant IANA timezone (Rule 71). */
export function getMemberAttendanceLocalDate(now: Date, timeZone?: string | null): string {
  const tz = timeZone?.trim() || MEMBER_ATTENDANCE_DEFAULT_TIMEZONE;
  const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: tz }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: MEMBER_ATTENDANCE_DEFAULT_TIMEZONE }).format(now);
  }
}

/** Shifts a YYYY-MM-DD civil date by deltaDays without local-timezone drift. */
export function shiftMemberAttendanceDate(isoDate: string, deltaDays: number): string {
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + deltaDays);
  return parsed.toISOString().slice(0, 10);
}

/** Normalizes PG date column or Date instance to civil YYYY-MM-DD. */
export function formatMemberAttendanceDate(value: string | Date): string {
  return typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}

/** Computes inclusive civil date bounds in tenant timezone. */
export function resolveMemberAttendanceDateBounds(
  filter: MemberAttendanceDateFilter | undefined,
  now: Date,
  timeZone?: string | null,
): MemberAttendanceDateBounds {
  const today = getMemberAttendanceLocalDate(now, timeZone);
  if (!filter || filter === 'ALL_TIME') return { today, startDate: null, endDate: null };
  if (filter === 'TODAY') return { today, startDate: today, endDate: today };
  if (filter === 'YESTERDAY') {
    const yesterday = shiftMemberAttendanceDate(today, -1);
    return { today, startDate: yesterday, endDate: yesterday };
  }
  if (filter === 'LAST_7_DAYS') return { today, startDate: shiftMemberAttendanceDate(today, -6), endDate: today };
  return { today, startDate: `${today.slice(0, 7)}-01`, endDate: today };
}

/** Parses ISO-8601 timestamp or HH:mm[:ss] combined with civil date into a UTC Date. */
export function parseMemberAttendanceTimestamp(raw: string | undefined, civilDate: string, fallback: Date | null): Date | null {
  if (!raw?.trim()) return fallback;
  const trimmed = raw.trim();
  const hhmm = HH_MM_RE.exec(trimmed);
  if (hhmm) return new Date(`${civilDate}T${hhmm[1]}:${hhmm[2]}:${hhmm[3] ?? '00'}.000Z`);
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) throw new MemberAttendanceInvalidPayloadException('Invalid attendance timestamp format.');
  return parsed;
}

/** Validates civil YYYY-MM-DD format strictly. */
export function assertMemberAttendanceDate(dateStr: string): string {
  const trimmed = dateStr.trim();
  if (!ISO_DATE_RE.test(trimmed)) throw new MemberAttendanceInvalidPayloadException('Date must be in YYYY-MM-DD format.');
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new MemberAttendanceInvalidPayloadException('Date is not a valid calendar day.');
  }
  return trimmed;
}

/** Enforces CHK_attend_checkout_ge_in invariant before DB write. */
export function assertMemberAttendanceTimeRange(checkInAt: Date | null, checkOutAt: Date | null): void {
  if (checkInAt && checkOutAt && checkOutAt.getTime() < checkInAt.getTime()) throw new MemberAttendanceInvalidTimeRangeException();
}

/** Computes whole non-negative duration minutes between check-in and check-out. */
export function computeMemberDurationMinutes(checkInAt: Date | null, checkOutAt: Date | null): number | undefined {
  if (!checkInAt || !checkOutAt) return undefined;
  const diffMs = checkOutAt.getTime() - checkInAt.getTime();
  return diffMs >= 0 ? Math.round(diffMs / 60_000) : undefined;
}

/** Masks phone PII preserving only last 4 digits (Rule 35). */
export function maskMemberPhone(phone: string | null | undefined): string | undefined {
  if (!phone?.trim()) return undefined;
  const digits = phone.replace(/\s+/g, '');
  return digits.length <= 4 ? '****' : `${'*'.repeat(Math.min(digits.length - 4, 6))}${digits.slice(-4)}`;
}

export function toDbSessionType(value: MemberAttendanceWireSessionType | undefined): MemberAttendanceDbSessionType | null {
  return value ? MEMBER_ATTENDANCE_SESSION_TO_DB[value] : null;
}

export function toWireSessionType(value: MemberAttendanceDbSessionType | null): MemberAttendanceWireSessionType | undefined {
  return value ? MEMBER_ATTENDANCE_SESSION_TO_WIRE[value] : undefined;
}

export function toWireMethodLabel(method: MemberAttendanceDbMethod | null): string | undefined {
  return method ? MEMBER_ATTENDANCE_METHOD_LABELS[method] : undefined;
}
