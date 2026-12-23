// RESPONSIBILITY: Projects Superadmin profile overview into PII-masked RAG markdown (Rule 117).
// FLOW: QueryController (?format=rag) -> mapSuperadminAccountProfileToRag() -> text/markdown without raw email/phone.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { SuperadminAccountProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';

/** Renders concise LLM-safe markdown omitting raw PII contact values (Rules 35 & 117). */
export function mapSuperadminAccountProfileToRag(
  profile: SuperadminAccountProfileWireData,
): string {
  const lines = [
    '# Superadmin Profile Overview',
    `- **Name:** ${profile.name}`,
    `- **Role:** ${profile.role}`,
    `- **Email:** ${maskEmail(profile.email)}`,
    `- **Phone:** ${profile.phone ? maskPhone(profile.phone) : 'Not set'}`,
    `- **Timezone:** ${profile.timezone ?? 'Asia/Kolkata'}`,
    `- **Language:** ${profile.language ?? 'en'}`,
    `- **2FA Enabled:** ${profile.twoFactorEnabled ? 'Yes' : 'No'}`,
    `- **Last Login:** ${profile.lastLoginAt}`,
  ];
  return lines.join('\n');
}
