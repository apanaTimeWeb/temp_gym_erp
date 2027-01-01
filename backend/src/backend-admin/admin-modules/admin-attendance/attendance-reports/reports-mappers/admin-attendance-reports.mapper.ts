// RESPONSIBILITY: Maps aggregated PostgreSQL branch/weekday rows into FE-contract JSON and Rule 117 Markdown RAG projections.
// FLOW: QueryService -> mappers -> HTTP response.

import {
  WEEKDAY_FULL_NAMES,
  WEEKDAY_SHORT_NAMES,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-constants/admin-attendance-reports.constants';
import {
  computeAttendanceRate,
  computeAvgDaily,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-domain/admin-attendance-reports.domain';

import type {
  AttendanceHeatmapCellView,
  AttendanceReportPayload,
  AttendanceSummaryRowView,
  BranchAttendanceTotalRow,
  BranchWeekdayAttendanceRow,
  ReportBranchRow,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-types/admin-attendance-reports.types';

function escapeCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim();
}

export function buildAttendanceReportPayload(
  branches: readonly ReportBranchRow[],
  totals: readonly BranchAttendanceTotalRow[],
  weekdays: readonly BranchWeekdayAttendanceRow[],
  inclusiveDays: number,
): AttendanceReportPayload {
  const totalsByBranch = new Map<string, { checkIns: number; records: number }>();
  for (const row of totals) {
    totalsByBranch.set(row.branch_id, {
      checkIns: Number(row.total_check_ins ?? 0),
      records: Number(row.total_records ?? 0),
    });
  }

  const dowByBranch = new Map<string, Map<number, { checkIns: number; records: number }>>();
  for (const row of weekdays) {
    const dow = Number(row.iso_dow);
    const map = dowByBranch.get(row.branch_id) ?? new Map<number, { checkIns: number; records: number }>();
    map.set(dow, { checkIns: Number(row.check_ins ?? 0), records: Number(row.total_records ?? 0) });
    dowByBranch.set(row.branch_id, map);
  }

  const attendanceSummary: AttendanceSummaryRowView[] = [];
  const attendanceHeatmap: AttendanceHeatmapCellView[] = [];

  for (const branch of branches) {
    const tot = totalsByBranch.get(branch.id) ?? { checkIns: 0, records: 0 };
    const dowMap = dowByBranch.get(branch.id) ?? new Map<number, { checkIns: number; records: number }>();

    let peakDow = 0;
    let peakCount = 0;
    for (let dow = 1; dow <= 7; dow += 1) {
      const cell = dowMap.get(dow) ?? { checkIns: 0, records: 0 };
      if (cell.checkIns > peakCount) {
        peakCount = cell.checkIns;
        peakDow = dow;
      }
      attendanceHeatmap.push({
        gymId: branch.id,
        gymName: branch.name,
        day: WEEKDAY_SHORT_NAMES[dow - 1] ?? 'Mon',
        count: cell.checkIns,
        rate: computeAttendanceRate(cell.checkIns, cell.records),
      });
    }

    attendanceSummary.push({
      gymId: branch.id,
      gymName: branch.name,
      avgDailyAttendance: computeAvgDaily(tot.checkIns, inclusiveDays),
      peakDay: peakDow > 0 ? (WEEKDAY_FULL_NAMES[peakDow - 1] ?? 'N/A') : 'N/A',
      attendanceRate: computeAttendanceRate(tot.checkIns, tot.records),
      totalCheckIns: tot.checkIns,
    });
  }

  return { attendanceSummary, attendanceHeatmap };
}

export function formatAttendanceReportAsRag(
  payload: AttendanceReportPayload,
  from: string,
  to: string,
): string {
  if (payload.attendanceSummary.length === 0) {
    return `# Attendance Report (${from} to ${to})\n\nNo branches found for this gym.`;
  }
  return [
    `# Attendance Report (${from} to ${to})`,
    '',
    '| Branch | Total Check-Ins | Avg Daily | Attendance Rate | Peak Day |',
    '|---|---|---|---|---|',
    ...payload.attendanceSummary.map(
      (r) => `| ${escapeCell(r.gymName)} | ${r.totalCheckIns} | ${r.avgDailyAttendance} | ${r.attendanceRate}% | ${r.peakDay} |`,
    ),
  ].join('\n');
}

export function formatBranchRefsAsRag(items: readonly ReportBranchRow[]): string {
  if (items.length === 0) return '# Attendance Report Branch References\n\nNo active branches found.';
  return [
    '# Attendance Report Branch References',
    '',
    ...items.map((b) => `- ${escapeCell(b.name)} (\`${b.id}\`)`),
  ].join('\n');
}
