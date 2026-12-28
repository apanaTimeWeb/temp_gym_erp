// RESPONSIBILITY: Projects manager profile into PII-masked Markdown for GET ?format=rag (Rules 35, 117).
// FLOW: QueryController (@RagResponse) -> mapProfileToRag -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { ManagerProfileWireData } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';

/** Renders manager profile Markdown masking email and phone so raw PII never leaks into RAG context. */
export function mapProfileToRag(profile: ManagerProfileWireData): string {
  const maskedPhone = profile.phone ? maskPhone(profile.phone) : 'Not provided';
  const branchLabel = profile.branchName || 'Unassigned';

  return [
    '# Manager Profile',
    '',
    `- **Name:** ${profile.name}`,
    `- **Email:** ${maskEmail(profile.email)}`,
    `- **Phone:** ${maskedPhone}`,
    `- **Role:** ${profile.role}`,
    `- **Branch:** ${branchLabel}`,
    `- **Joined:** ${profile.joinedAt}`,
  ].join('\n');
}
