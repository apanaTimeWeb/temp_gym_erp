// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/hr/performance?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatHrPerformanceAsRag() -> text/markdown response.

import type { StaffPerformanceRecordView } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';

/** Renders token-optimized staff performance Markdown with zero global helper dependencies. */
export function formatHrPerformanceAsRag(rows: readonly StaffPerformanceRecordView[]): string {
  const lines = [
    `# Staff Performance Analytics (${rows.length} staff)`,
    '',
    ...rows.map(
      (r) =>
        `- ${r.name} (${r.role}, ${r.branchName}): status=${r.status} sessions=${r.sessionsTaken} pt=${r.ptAssignmentsCount} attendance=${r.attendancePct}%(n=${r.attendanceLogsCount}) rating=${r.ratingAvailable ? `${r.rating}/5(n=${r.ratingCount})` : 'N/A'} membersAdded=${r.membersAdded}`,
    ),
  ];
  return lines.join('\n');
}
