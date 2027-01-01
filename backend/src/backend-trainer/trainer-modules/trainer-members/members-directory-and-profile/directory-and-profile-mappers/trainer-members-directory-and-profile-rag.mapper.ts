// RESPONSIBILITY: Local PII-masked RAG Markdown projections for all trainer members GET endpoints (Rules 35, 117).
// FLOW: ResponseInterceptor detects @RagResponse -> local RAG mapper -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type {
  TrainerBroadcastSummaryWireData,
  TrainerDietSnapshotWire,
  TrainerMemberAttendanceDayWire,
  TrainerMemberProgressEntryWire,
  TrainerMembersListWireData,
  TrainerMembersStatsWireData,
  TrainerMemberWireData,
  TrainerWorkoutSnapshotWire,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';

/** Renders PII-masked member roster Markdown. */
export function mapMembersListToRag(data: TrainerMembersListWireData): string {
  const header = ['# Trainer Assigned Members', '', `- **Total:** ${data.total}`, `- **Page:** ${data.page}`, ''];
  if (data.members.length === 0) return [...header, 'No assigned members matched the filter.'].join('\n');
  const lines = data.members.map(
    (m) => `- **${m.name}** (${m.membershipNumber ?? m.id}) | ${m.status} | ${m.email ? maskEmail(m.email) : '—'} | ${maskPhone(m.phone)} | Expiry: ${m.expiryDate || '—'}`,
  );
  return [...header, ...lines].join('\n');
}

/** Renders member stats KPIs Markdown. */
export function mapMembersStatsToRag(data: TrainerMembersStatsWireData): string {
  return ['# Trainer Member KPIs', '', `- **Total:** ${data.total}`, `- **Active:** ${data.active}`, `- **Pending/Due:** ${data.pending}`, `- **Expired:** ${data.expired}`].join('\n');
}

/** Renders PII-masked single member profile Markdown (omits private medical notes and raw PII). */
export function mapMemberDetailToRag(data: TrainerMemberWireData): string {
  return [
    `# Member Profile: ${data.name}`,
    '',
    `- **Code:** ${data.membershipNumber ?? data.id}`,
    `- **Status:** ${data.status}`,
    `- **Email:** ${data.email ? maskEmail(data.email) : '—'}`,
    `- **Phone:** ${maskPhone(data.phone)}`,
    `- **Branch:** ${data.branch || '—'}`,
    `- **Plan:** ${data.plan?.name ?? '—'} (${data.billingCycle})`,
    `- **PT Active:** ${data.isPT ? 'Yes' : 'No'}`,
  ].join('\n');
}

/** Renders broadcast summary Markdown. */
export function mapBroadcastSummaryToRag(data: TrainerBroadcastSummaryWireData): string {
  return ['# Trainer Broadcast Audience Summary', '', `- **Total Assigned:** ${data.totalCount}`, `- **PT Members:** ${data.ptCount}`, `- **Needs Attention:** ${data.attentionCount}`].join('\n');
}

/** Renders diet plans catalog Markdown. */
export function mapDietPlansToRag(data: { dietPlans: TrainerDietSnapshotWire[]; total: number }): string {
  const lines = data.dietPlans.map((d) => `- **${d.name}** (${d.goal ?? 'General'}) — ${d.calories ?? '—'} kcal`);
  return ['# Available Diet Plans', '', `- **Total:** ${data.total}`, '', ...lines].join('\n');
}

/** Renders workout plans catalog Markdown. */
export function mapWorkoutPlansToRag(data: { workouts: TrainerWorkoutSnapshotWire[]; total: number }): string {
  const lines = data.workouts.map((w) => `- **${w.name}** (${w.level ?? '—'}, ${w.days ?? 0} days)`);
  return ['# Available Workout Plans', '', `- **Total:** ${data.total}`, '', ...lines].join('\n');
}

/** Renders member monthly attendance Markdown. */
export function mapMemberAttendanceToRag(rows: TrainerMemberAttendanceDayWire[]): string {
  const present = rows.filter((r) => r.status === 'P').length;
  const absent = rows.filter((r) => r.status === 'A').length;
  return ['# Member Monthly Attendance', '', `- **Days Tracked:** ${rows.length}`, `- **Present:** ${present}`, `- **Absent:** ${absent}`].join('\n');
}

/** Renders member progress entries Markdown. */
export function mapMemberProgressToRag(rows: TrainerMemberProgressEntryWire[]): string {
  const lines = rows.map((r) => `- **${r.date}:** ${r.weightKg} kg (BF%: ${r.bodyFatPercent ?? '—'})`);
  return ['# Member Progress Entries', '', ...lines].join('\n');
}
