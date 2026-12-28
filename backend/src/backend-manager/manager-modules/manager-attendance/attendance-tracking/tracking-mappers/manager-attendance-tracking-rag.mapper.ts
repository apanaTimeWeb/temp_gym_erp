// RESPONSIBILITY: Local RAG markdown formatters for all 5 attendance-tracking GET ?format=rag routes (Rule 117).
import type {
  AttendanceStatsWire,
  AttendanceWire,
  MemberSnapshotWire,
  StaffSnapshotWire,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';

function formatRecordLine(r: AttendanceWire): string {
  const who = r.member?.name ?? r.staff?.name ?? 'Unknown';
  const dur = r.durationMinutes !== undefined ? `${r.durationMinutes}m` : 'in-progress/N/A';
  return `- **${who}** [${r.type}] — ${r.date} | ${r.status} | ${r.checkInMethod ?? 'N/A'} | ${dur}`;
}

export function mapAttendanceListToRag(payload: { readonly attendances: AttendanceWire[]; readonly total: number }): string {
  const lines = [`# Attendance Records (${payload.total} total)`, ''];
  if (payload.attendances.length === 0) return [...lines, '_No attendance records matched the current filters._'].join('\n');
  return [...lines, ...payload.attendances.map(formatRecordLine)].join('\n');
}

export function mapAttendanceStatsToRag(stats: AttendanceStatsWire): string {
  return [
    '# Attendance Check-In Stats',
    `- **Total Check-Ins:** ${stats.totalCheckIns}`,
    `- **Member Check-Ins:** ${stats.memberCheckIns}`,
    `- **Staff Check-Ins:** ${stats.staffCheckIns}`,
  ].join('\n');
}

export function mapAttendanceHistoryToRag(rows: readonly AttendanceWire[]): string {
  const lines = [`# Attendance History (${rows.length})`, ''];
  if (rows.length === 0) return [...lines, '_No attendance entries found._'].join('\n');
  return [...lines, ...rows.map(formatRecordLine)].join('\n');
}

export function mapMemberSnapshotsToRag(payload: { readonly members: MemberSnapshotWire[] }): string {
  const lines = [`# Attendance Members (${payload.members.length})`, ''];
  if (payload.members.length === 0) return [...lines, '_No matching members found._'].join('\n');
  return [...lines, ...payload.members.map((m) => `- **${m.name}** [${m.status}] — ${m.planName ?? 'No Plan'} (${m.phone})`)].join('\n');
}

export function mapStaffSnapshotsToRag(payload: { readonly staff: StaffSnapshotWire[] }): string {
  const lines = [`# Attendance Staff (${payload.staff.length})`, ''];
  if (payload.staff.length === 0) return [...lines, '_No matching staff found._'].join('\n');
  return [...lines, ...payload.staff.map((s) => `- **${s.name}** (${s.role}) [${s.status}] (${s.phone})`)].join('\n');
}
