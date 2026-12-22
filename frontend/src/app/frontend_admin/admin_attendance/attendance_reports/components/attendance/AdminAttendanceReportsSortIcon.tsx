"use client";
// RESPONSIBILITY: Renders the sortable-direction icon for an Admin Reports attendance header.
// DATA FLOW: column sort props → AdminAttendanceReportsSortIcon → uniform lucide-react sort icon.

import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import type { AdminAttendanceReportsSortIconProps } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsSortIconPropsTypes';

/** @description Displays neutral/ascending/descending sort icons with semantic foreground tokens. */
export default function AdminAttendanceReportsSortIcon({ column, sortKey, sortDir }: AdminAttendanceReportsSortIconProps) {
  if (column !== sortKey) return <ChevronsUpDown size={18} className="text-disabled" strokeWidth={2} aria-hidden="true" />;
  return sortDir === 'asc' ? (
    <ChevronUp size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
  ) : (
    <ChevronDown size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
  );
}
