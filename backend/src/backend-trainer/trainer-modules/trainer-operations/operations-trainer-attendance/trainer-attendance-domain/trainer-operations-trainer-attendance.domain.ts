// RESPONSIBILITY: Pure ORM-free domain logic for timezone date bounds, timestamps, masking, and duration math (Rules 35, 71, 89).
// FLOW: Services/Mappers -> pure helpers (zero DB or NestJS imports).

import {
  TRAINER_ATTENDANCE_DEFAULT_TIMEZONE,
  TRAINER_ATTENDANCE_METHOD_LABELS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import {
  TrainerAttendanceInvalidPayloadException,
  TrainerAttendanceInvalidTimeRangeException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-exceptions/trainer-operations-trainer-attendance.exceptions';

import type {
  TrainerAttendanceDateFilter,
  TrainerAttendanceDbMethod,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import type { AttendanceDateBounds } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

/** Formats a Date into YYYY-MM-DD in the tenant IANA timezone (Rule 71). */
export function getTenantLocalDate(now: Date, timeZone?: string | null): string {
  const tz = timeZone?.trim() || TRAINER_ATTENDANCE_DEFAULT_TIMEZONE;
  const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: tz }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: TRAINER_ATTENDANCE_DEFAULT_TIMEZONE }).format(now);
  }
}

/** Shifts a YYYY-MM-DD civil date by deltaDays without local-timezone drift. */
export function shiftCivilDate(isoDate: string, deltaDays: number): string {
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + deltaDays);
  return parsed.toISOString().slice(0, 10);
}

/** Normalizes PG date column or Date instance to civil YYYY-MM-DD. */
export function formatCivilDate(value: string | Date): string {
  return typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}

/** Computes startDate/endDate inclusive bounds for attendance filter enums in tenant TZ. */
export function resolveAttendanceDateBounds(
  filter: TrainerAttendanceDateFilter | undefined,
  now: Date,
  timeZone?: string | null,
): AttendanceDateBounds {
  const today = getTenantLocalDate(now, timeZone);
  if (!filter || filter === 'ALL_TIME') return { today, startDate: null, endDate: null };
  if (filter === 'TODAY') return { today, startDate: today, endDate: today };
  if (filter === 'YESTERDAY') {
    const yesterday = shiftCivilDate(today, -1);
    return { today, startDate: yesterday, endDate: yesterday };
  }
  if (filter === 'LAST_7_DAYS') return { today, startDate: shiftCivilDate(today, -6), endDate: today };
  return { today, startDate: `${today.slice(0, 7)}-01`, endDate: today };
}

/** Parses ISO-8601 timestamp or HH:mm[:ss] combined with civil date into a UTC Date. */
export function parseAttendanceTimestamp(raw: string | undefined, civilDate: string, fallback: Date | null): Date | null {
  if (!raw?.trim()) return fallback;
  const trimmed = raw.trim();
  const hhmm = HH_MM_RE.exec(trimmed);
  if (hhmm) return new Date(`${civilDate}T${hhmm[1]}:${hhmm[2]}:${hhmm[3] ?? '00'}.000Z`);
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) throw new TrainerAttendanceInvalidPayloadException('Invalid attendance timestamp format.');
  return parsed;
}

/** Validates civil YYYY-MM-DD format strictly. */
export function assertCivilDate(dateStr: string): string {
  const trimmed = dateStr.trim();
  if (!ISO_DATE_RE.test(trimmed)) throw new TrainerAttendanceInvalidPayloadException('Date must be in YYYY-MM-DD format.');
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new TrainerAttendanceInvalidPayloadException('Date is not a valid calendar day.');
  }
  return trimmed;
}

/** Enforces CHK_attend_checkout_ge_in invariant before DB write. */
export function assertValidTimeRange(checkInAt: Date | null, checkOutAt: Date | null): void {
  if (checkInAt && checkOutAt && checkOutAt.getTime() < checkInAt.getTime()) throw new TrainerAttendanceInvalidTimeRangeException();
}

/** Computes whole non-negative duration minutes between check-in and check-out. */
export function computeDurationMinutes(checkInAt: Date | null, checkOutAt: Date | null): number | undefined {
  if (!checkInAt || !checkOutAt) return undefined;
  const diffMs = checkOutAt.getTime() - checkInAt.getTime();
  return diffMs >= 0 ? Math.round(diffMs / 60_000) : undefined;
}

/** Masks phone PII preserving only last 4 digits (Rule 35). */
export function maskPhoneNumber(phone: string | null | undefined): string | undefined {
  if (!phone?.trim()) return undefined;
  const digits = phone.replace(/\s+/g, '');
  return digits.length <= 4 ? '****' : `${'*'.repeat(Math.min(digits.length - 4, 6))}${digits.slice(-4)}`;
}

/** Maps canonical DB check-in method enum to display label matching FE mock fixtures. */
export function toWireCheckInMethod(method: TrainerAttendanceDbMethod | null): string | undefined {
  return method ? TRAINER_ATTENDANCE_METHOD_LABELS[method] : undefined;
}
