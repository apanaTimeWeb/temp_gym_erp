// RESPONSIBILITY: Local Markdown mappers powering ?format=rag across Unit 13 GET endpoints (Rule 117 — zero raw PII/internal IDs).
// FLOW: ResponseInterceptor (?format=rag) -> local RAG mapper -> text/markdown; charset=utf-8.

import type {
  TrainerAttendanceListWire,
  TrainerAttendanceMemberBasicWire,
  TrainerAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';

/** Renders paginated attendance records as concise PII-free Markdown. */
export function mapAttendanceListToRag(data: TrainerAttendanceListWire): string {
  const lines = [
    '# Trainer Attendance Records',
    '',
    `Total: ${data.total} (Page ${data.page}, Limit ${data.limit})`,
    '',
  ];
  if (data.attendance.length === 0) {
    lines.push('No attendance records found.');
    return lines.join('\n');
  }
  for (const row of data.attendance) {
    const label = row.type === 'MEMBER' ? (row.member?.name ?? 'Member') : (row.staff?.name ?? 'Staff');
    const dur = row.durationMinutes !== undefined ? ` (${row.durationMinutes}m)` : '';
    const state = row.checkOut ? 'Checked Out' : 'Open';
    lines.push(`- **${row.date}** [${row.type}] ${label} — ${state}${dur}`);
  }
  return lines.join('\n');
}

/** Renders attendance summary counters as Markdown. */
export function mapAttendanceStatsToRag(data: TrainerAttendanceStatsWire): string {
  return [
    '# Attendance Summary',
    '',
    `- Total Check-Ins: ${data.totalCheckIns}`,
    `- Member Check-Ins: ${data.memberCheckIns}`,
    `- Staff Check-Ins: ${data.staffCheckIns}`,
  ].join('\n');
}

/** Renders assigned members lookup as PII-free Markdown (no phone numbers). */
export function mapMembersBasicToRag(data: TrainerAttendanceMemberBasicWire[]): string {
  const lines = ['# Assigned Members for Attendance', ''];
  if (data.length === 0) {
    lines.push('No assigned members found.');
    return lines.join('\n');
  }
  for (const member of data) lines.push(`- ${member.name}`);
  return lines.join('\n');
}
