// RESPONSIBILITY: Builds and downloads sanitized CSV exports for the active Attendance records page.
import { format } from 'date-fns';

import { ManagerAttendanceTrackingDisplayValue } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';
import type { Attendance } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

function escapeCsvCell(cell: unknown): string {
  const raw = String(cell ?? '');
  const safe = /^[\s]*[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** @description Generates a formula-safe UTF-8 CSV download from attendance rows with localized headers. */
export function exportManagerAttendanceTrackingCsv(records: Attendance[], t: (key: string) => string): void {
  const header = [t('CSV_DATE'), t('CSV_NAME'), t('CSV_ROLE'), t('CSV_STATUS'), t('CSV_CHECK_IN'), t('CSV_CHECK_OUT')];
  const rows = records.map((record) => [
    record.date,
    ManagerAttendanceTrackingDisplayValue(record.member?.name || record.staff?.name),
    record.type === 'MEMBER' ? t('COPY_MEMBER') : t('COPY_STAFF'),
    ManagerAttendanceTrackingDisplayValue(record.status),
    ManagerAttendanceTrackingDisplayValue(record.checkIn),
    ManagerAttendanceTrackingDisplayValue(record.checkOut ?? record.checkOutTime),
  ]);
  const csvContent = [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `attendance_export_${format(new Date(), 'yyyy-MM-dd')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
