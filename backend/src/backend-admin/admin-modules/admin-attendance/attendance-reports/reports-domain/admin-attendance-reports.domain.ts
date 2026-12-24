// RESPONSIBILITY: Pure domain validators for inclusive calendar date ranges (<=366d), branch UUIDs, and rounded rate math.
// FLOW: QueryService/Mapper -> pure domain functions (zero ORM deps).

import {
  ATTENDANCE_REPORTS_LIMITS,
  ATTENDANCE_REPORTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-constants/admin-attendance-reports.constants';
import {
  AttendanceReportsInvalidDatesException,
  AttendanceReportsInvalidIdException,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-exceptions/admin-attendance-reports.exceptions';

const MS_PER_DAY = 86_400_000;

function parseIsoCalendarDate(raw: string): number | null {
  if (!ATTENDANCE_REPORTS_PATTERNS.ISO_DATE.test(raw)) return null;
  const [y, m, d] = raw.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

/** Validates real ISO calendar dates (`to >= from`, span <= 366d) and returns inclusive day count. */
export function validateReportDateRange(from: string, to: string): number {
  const startMs = parseIsoCalendarDate(from);
  const endMs = parseIsoCalendarDate(to);
  if (startMs === null || endMs === null || endMs < startMs) throw new AttendanceReportsInvalidDatesException();
  const inclusiveDays = Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
  if (inclusiveDays > ATTENDANCE_REPORTS_LIMITS.MAX_RANGE_DAYS) throw new AttendanceReportsInvalidDatesException();
  return inclusiveDays;
}

/** Validates optional branchId filter (`all`/empty -> null, otherwise RFC UUID). */
export function parseOptionalReportBranchId(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'all') return null;
  if (!ATTENDANCE_REPORTS_PATTERNS.UUID.test(trimmed)) throw new AttendanceReportsInvalidIdException();
  return trimmed.toLowerCase();
}

/** Computes clamped percentage [0, 100] rounded to 1 decimal place (0 when denominator is 0). */
export function computeAttendanceRate(checkIns: number, totalRecords: number): number {
  if (totalRecords <= 0 || checkIns <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((checkIns * 1000) / totalRecords) / 10));
}

/** Computes average daily check-ins rounded to 1 decimal place. */
export function computeAvgDaily(checkIns: number, inclusiveDays: number): number {
  if (inclusiveDays <= 0 || checkIns <= 0) return 0;
  return Math.round((checkIns * 10) / inclusiveDays) / 10;
}
