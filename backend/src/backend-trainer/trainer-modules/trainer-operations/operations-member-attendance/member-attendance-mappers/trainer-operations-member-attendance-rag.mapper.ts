// RESPONSIBILITY: Local Markdown mappers powering ?format=rag across Unit 14 GET endpoints (Rule 117 — zero raw PII/internal IDs).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import type {
  MemberAttendanceBasicWire,
  MemberAttendanceListWire,
  MemberAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';

/** Renders paginated member attendance records as concise PII-free Markdown. */
export function mapMemberAttendanceListToRag(data: MemberAttendanceListWire): string {
  const lines = ['# Member Attendance Records', '', `Total: ${data.total} (Page ${data.page}, Limit ${data.limit})`, ''];
  if (data.attendance.length === 0) {
    lines.push('No member attendance records found.');
    return lines.join('\n');
  }
  for (const row of data.attendance) {
    const label = row.member?.name ?? 'Member';
    const session = row.sessionType ? ` [${row.sessionType}]` : '';
    const dur = row.durationMinutes !== undefined ? ` (${row.durationMinutes}m)` : '';
    const state = row.checkOut ? 'Checked Out' : 'Open';
    lines.push(`- **${row.date}** ${label}${session} — ${state}${dur}`);
  }
  return lines.join('\n');
}

/** Renders member attendance summary counters as Markdown. */
export function mapMemberAttendanceStatsToRag(data: MemberAttendanceStatsWire): string {
  return [
    '# Member Attendance Summary',
    '',
    `- Total Check-Ins: ${data.totalCheckIns}`,
    `- Member Check-Ins: ${data.memberCheckIns}`,
    `- Staff Check-Ins: ${data.staffCheckIns}`,
  ].join('\n');
}

/** Renders assigned members lookup as PII-free Markdown (no phone numbers). */
export function mapMemberAttendanceBasicsToRag(data: MemberAttendanceBasicWire[]): string {
  const lines = ['# Assigned Members for Attendance', ''];
  if (data.length === 0) {
    lines.push('No assigned members found.');
    return lines.join('\n');
  }
  for (const member of data) lines.push(`- ${member.name}`);
  return lines.join('\n');
}
