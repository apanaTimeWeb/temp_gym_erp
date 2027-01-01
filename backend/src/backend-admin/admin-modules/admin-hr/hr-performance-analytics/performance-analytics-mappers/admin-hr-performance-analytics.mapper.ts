// RESPONSIBILITY: Maps real TENANT_DB staff performance rows with zero fabricated rating/membersAdded values (Rule 03).
// FLOW: QueryService -> mapStaffPerformanceRows() -> JSON or RAG mapper.

import { derivePerformanceStatus } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-domain/admin-hr-performance-analytics.domain';

import type {
  HrPerfRawRow,
  StaffPerformanceRecordView,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';

/** Pure mapper projecting real staff ratings (FCR-144) and membersAdded attributions (FCR-145). */
export function mapStaffPerformanceRows(rows: readonly HrPerfRawRow[]): StaffPerformanceRecordView[] {
  return rows.map((r) => {
    const attendanceLogsCount = Math.max(0, Number(r.attendanceLogsCount ?? 0));
    const attendancePct = Math.max(0, Math.min(100, Number(r.attendancePct ?? 0)));
    const ratingCount = Math.max(0, Number(r.ratingCount ?? 0));
    const rating = ratingCount > 0 ? Math.max(0, Math.min(5, Number(r.avgRating ?? 0))) : 0;
    return {
      id: r.id,
      name: r.name,
      role: r.role,
      branchName: r.branchName,
      sessionsTaken: Math.max(0, Number(r.sessionsTaken ?? 0)),
      ptAssignmentsCount: Math.max(0, Number(r.ptAssignmentsCount ?? 0)),
      membersAdded: Math.max(0, Number(r.membersAdded ?? 0)),
      membersAddedAvailable: true,
      attendanceLogsCount,
      attendancePct,
      rating,
      ratingCount,
      ratingAvailable: ratingCount > 0,
      status: derivePerformanceStatus(attendancePct, attendanceLogsCount),
    };
  });
}
