// RESPONSIBILITY: Pure export policy validators for real calendar dates (<=366d), 48h Rule 110 expiry, and canonical enum normalization.
// FLOW: Orchestrator -> domain validators (zero ORM deps).

import {
  DATA_EXPORT_LIMITS,
  DATA_EXPORT_PATTERNS,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';
import {
  DataExportInvalidDatesException,
  DataExportInvalidFormatException,
  DataExportInvalidTypeException,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-exceptions/admin-data-export-requests.exceptions';
import {
  DataExportFormat,
  DataExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;

const FORMAT_MAP: Record<string, DataExportFormat> = {
  CSV: DataExportFormat.CSV,
  XLSX: DataExportFormat.XLSX,
  'EXCEL (.XLSX)': DataExportFormat.XLSX,
  PDF: DataExportFormat.PDF,
};

const TYPE_MAP: Record<string, DataExportType> = {
  MEMBERS: DataExportType.MEMBERS,
  PAYMENTS: DataExportType.PAYMENTS,
  ATTENDANCE: DataExportType.ATTENDANCE,
  STAFF: DataExportType.STAFF,
  FULL_REPORT: DataExportType.FULL_REPORT,
  'FULL REPORT': DataExportType.FULL_REPORT,
};

function parseIsoCalendarDate(raw: string): number | null {
  if (!DATA_EXPORT_PATTERNS.ISO_DATE.test(raw)) return null;
  const [y, m, d] = raw.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

export function normalizeExportType(raw: string): DataExportType {
  const mapped = TYPE_MAP[raw.trim().toUpperCase()];
  if (!mapped) throw new DataExportInvalidTypeException();
  return mapped;
}

export function normalizeExportFormat(raw: string): DataExportFormat {
  const mapped = FORMAT_MAP[raw.trim().toUpperCase()];
  if (!mapped) throw new DataExportInvalidFormatException();
  return mapped;
}

/** Validates real ISO calendar dates, ordering, and max 366-day range guard. */
export function assertExportDateRange(fromDate: string, toDate: string): void {
  const startMs = parseIsoCalendarDate(fromDate);
  const endMs = parseIsoCalendarDate(toDate);
  if (startMs === null || endMs === null || endMs < startMs) throw new DataExportInvalidDatesException();
  const spanDays = Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
  if (spanDays > DATA_EXPORT_LIMITS.MAX_RANGE_DAYS) throw new DataExportInvalidDatesException();
}

/** Computes Rule 110 48-hour expiry timestamp in UTC. */
export function computeExportExpiresAt(now: Date = new Date()): Date {
  return new Date(now.getTime() + DATA_EXPORT_LIMITS.EXPIRY_HOURS * MS_PER_HOUR);
}
