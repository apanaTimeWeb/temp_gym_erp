// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper masking email & phone (Rules 35, 117 & Gate 13).
// FLOW: QueryService -> formatAdminProfileAsRag() -> text/markdown response.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { AdminProfileDataView } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';

/** Renders token-optimized admin profile Markdown with masked contact PII. */
export function formatAdminProfileAsRag(profile: AdminProfileDataView): string {
  return [
    `# Admin Profile (${profile.role})`,
    '',
    `- Name: ${profile.name}`,
    `- Email: ${maskEmail(profile.email)}`,
    `- Phone: ${profile.phone ? maskPhone(profile.phone) : 'Not set'}`,
    `- Branch: ${profile.branchName || 'All Branches'}`,
    `- Joined At: ${profile.joinedAt}`,
  ].join('\n');
}
