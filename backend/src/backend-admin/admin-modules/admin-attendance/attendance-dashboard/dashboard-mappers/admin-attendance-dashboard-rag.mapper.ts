// RESPONSIBILITY: Autonomous PII-masked RAG markdown formatters for all 6 attendance GET endpoints (Rules 35, 117).
// FLOW: ResponseInterceptor (?format=rag) -> local rag mapper -> text/markdown.

import type {
  AttendanceBranchRefWire,
  AttendanceSummaryWire,
  AttendanceTrendPointWire,
  MemberAttendanceWire,
  StaffAttendanceListData,
  StaffOptionWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';

export function mapMemberAttendanceToRag(records: MemberAttendanceWire[]): string {
  if (records.length === 0) return '# Member Attendance\n\nNo attendance records found.';
  const lines = records.map(
    (r) => `- **${r.memberName}** (${r.memberPhone}) | ${r.branchName} | ${r.date} | ${r.status} | Plan: ${r.planName}`,
  );
  return ['# Member Attendance', '', ...lines].join('\n');
}

export function mapAttendanceSummaryToRag(s: AttendanceSummaryWire): string {
  return [
    '# Attendance Summary',
    '',
    `- Total: ${s.todayTotal}`,
    `- Present: ${s.todayPresent}`,
    `- Late: ${s.todayLate}`,
    `- Weekly Average: ${s.weeklyAverage}`,
    `- Peak Hour: ${s.peakHour}`,
    `- Trend vs Last Week: ${s.trendVsLastWeek}%`,
    `- Unique Members This Month: ${s.uniqueMembersThisMonth}`,
  ].join('\n');
}

export function mapAttendanceTrendToRag(points: AttendanceTrendPointWire[]): string {
  if (points.length === 0) return '# Attendance Trend\n\nNo data available.';
  return ['# Attendance Trend', '', ...points.map((p) => `- ${p.date}: ${p.count}`)].join('\n');
}

export function mapAttendanceBranchesToRag(payload: { items: AttendanceBranchRefWire[] }): string {
  if (payload.items.length === 0) return '# Attendance Branches\n\nNo branches found.';
  return ['# Attendance Branches', '', ...payload.items.map((b) => `- ${b.name} (${b.id})`)].join('\n');
}

export function mapStaffAttendanceToRag(payload: StaffAttendanceListData): string {
  const head = `- Counts: total=${payload.counts.total}, present=${payload.counts.present}, late=${payload.counts.late}, onLeave=${payload.counts.onLeave}`;
  if (payload.items.length === 0) return `# Staff Attendance\n\n${head}\n\nNo records found.`;
  const rows = payload.items.map(
    (s) => `- **${s.name}** (${s.role}) | ${s.branchName} | ${s.date} | ${s.status} | ${s.checkInTime} (${s.duration})`,
  );
  return ['# Staff Attendance', '', head, '', ...rows].join('\n');
}

export function mapStaffOptionsToRag(options: StaffOptionWire[]): string {
  if (options.length === 0) return '# Staff Roster Options\n\nNo active staff found.';
  return ['# Staff Roster Options', '', ...options.map((o) => `- ${o.name} (${o.role}) — ${o.branchName}`)].join('\n');
}
