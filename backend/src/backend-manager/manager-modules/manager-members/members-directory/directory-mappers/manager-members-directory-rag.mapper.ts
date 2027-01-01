// RESPONSIBILITY: PII-masked Markdown projections for GET /api/v1/manager/members ?format=rag (Rules 35, 117).
// FLOW: QueryController (@RagResponse) -> mapMember*ToRag -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type {
  MemberStatsWireData,
  MemberWireData,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';

/** Renders single member detail as Markdown masking email/phone PII. */
export function mapMemberDetailToRag(member: MemberWireData): string {
  return [
    `# Member: ${member.name}`,
    '',
    `- **Code:** ${member.membershipNumber ?? 'N/A'}`,
    `- **Status:** ${member.status}`,
    `- **Email:** ${member.email ? maskEmail(member.email) : 'Not provided'}`,
    `- **Phone:** ${maskPhone(member.phone)}`,
    `- **Branch:** ${member.branch || 'Unassigned'}`,
    `- **Expiry:** ${member.expiryDate}`,
    `- **Paid:** INR ${(member.paidAmount / 100).toFixed(2)}`,
    `- **Pending:** INR ${(member.pendingAmount / 100).toFixed(2)}`,
  ].join('\n');
}

/** Renders paginated member list as Markdown masking contact PII. */
export function mapMembersListToRag(payload: {
  members: MemberWireData[];
  total: number;
}): string {
  if (payload.members.length === 0) {
    return '# Members Directory\n\nNo members matched the selected filters.';
  }
  const rows = payload.members.map(
    (m) => `| ${m.membershipNumber ?? ''} | ${m.name} | ${maskPhone(m.phone)} | ${m.status} | ${m.expiryDate} |`,
  );
  return [
    `# Members Directory (${payload.total} total)`,
    '',
    '| Code | Name | Phone | Status | Expiry |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

/** Renders member stats KPIs as Markdown. */
export function mapMemberStatsToRag(stats: MemberStatsWireData): string {
  return [
    '# Member Statistics',
    '',
    `- **Total:** ${stats.total}`,
    `- **Active:** ${stats.active}`,
    `- **Pending Dues:** ${stats.pending}`,
    `- **Expired:** ${stats.expired}`,
    `- **Blacklisted:** ${stats.blacklisted}`,
  ].join('\n');
}
