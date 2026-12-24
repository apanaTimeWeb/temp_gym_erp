// RESPONSIBILITY: Autonomous PII-free RAG markdown formatters for all 4 members-directory GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local rag mapper -> text/markdown (zero phone/email/aadhaar/medical leaks).

import type {
  AdminMembersSummaryWire,
  AdminMemberWire,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

function formatMemberBullet(member: AdminMemberWire): string {
  const flags: string[] = [];
  if (member.isPT) flags.push('PT');
  if (member.isBlacklisted) flags.push('BLACKLISTED');
  const suffix = flags.length > 0 ? ` [${flags.join(', ')}]` : '';
  return `- **${member.name}** (${member.memberCode}) | Branch: ${member.branchName} | Plan: ${member.planName || 'None'} | Status: ${member.status}${suffix} | Expiry: ${member.expiryDate || 'N/A'} | DueMinor: ${member.pendingAmountMinor} ${member.currency} | Visits: ${member.totalVisits ?? 0}`;
}

/** Projects paginated member directory list to PII-stripped markdown bullets. */
export function mapMembersListToRag(data: AdminMemberWire[]): string {
  if (data.length === 0) {
    return '# Members Directory\n\nNo matching members found.';
  }
  return ['# Members Directory', '', ...data.map(formatMemberBullet)].join('\n');
}

/** Projects one member profile to PII-stripped markdown (strips phone, email, Aadhaar, address, medical, emergency). */
export function mapMemberDetailToRag(member: AdminMemberWire): string {
  const lines = [
    `# Member Profile: ${member.name}`,
    '',
    `- Member Code: ${member.memberCode}`,
    `- Branch: ${member.branchName}`,
    `- Plan: ${member.planName || 'None'}`,
    `- Status: ${member.status}`,
    `- Join Date: ${member.joinDate || 'N/A'}`,
    `- Expiry Date: ${member.expiryDate || 'N/A'}`,
    `- Pending Dues (minor units): ${member.pendingAmountMinor} ${member.currency}`,
    `- Gender: ${member.gender || 'Unspecified'}`,
    `- Personal Training: ${member.isPT ? 'Yes' : 'No'}`,
    `- Blacklisted: ${member.isBlacklisted ? 'Yes' : 'No'}`,
    `- Total Visits: ${member.totalVisits ?? 0}`,
  ];
  if (member.assignedTrainerName) lines.push(`- Assigned Trainer: ${member.assignedTrainerName}`);
  if (member.lastCheckIn) lines.push(`- Last Check-In: ${member.lastCheckIn}`);
  return lines.join('\n');
}

/** Projects member directory KPI summary to compact markdown bullets. */
export function mapMembersSummaryToRag(summary: AdminMembersSummaryWire): string {
  return [
    '# Members Directory Summary',
    '',
    `- Total Members: ${summary.totalMembers}`,
    `- Active Members: ${summary.activeMembers}`,
    `- Expired Members: ${summary.expiredMembers}`,
    `- Members With Dues/Pending: ${summary.pendingMembers}`,
    `- Expiring This Week: ${summary.expiringThisWeek}`,
    `- Expiring This Month: ${summary.expiringThisMonth}`,
    `- Total Outstanding (minor units): ${summary.totalOutstandingMinor} ${summary.currency}`,
    `- Mixed Currencies Detected: ${summary.hasMixedCurrencies ? 'Yes' : 'No'}`,
    `- New This Month: ${summary.newThisMonth}`,
  ].join('\n');
}

/** Projects export endpoint RAG request to a safe metadata notice without dumping raw CSV rows. */
export function mapMembersExportToRag(csv: string): string {
  const lineCount = csv ? Math.max(0, csv.split('\n').length - 1) : 0;
  return `# Members Directory Export\n\n- Format: Privacy-minimized 7-column CSV\n- Exported Rows: ${lineCount}\n- Note: Omit \`?format=rag\` to receive the CSV string payload.`;
}
