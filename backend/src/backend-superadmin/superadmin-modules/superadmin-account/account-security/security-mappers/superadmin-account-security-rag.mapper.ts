// RESPONSIBILITY: Projects Superadmin security overview into PII-masked RAG markdown (Rule 117).
// FLOW: QueryController (?format=rag) -> mapSuperadminAccountSecurityToRag() -> text/markdown without raw email/phone.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type { SuperadminSecurityProfileWireData } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';

/** Renders concise LLM-safe markdown for account-security omitting raw PII contact values (Rules 35 & 117). */
export function mapSuperadminAccountSecurityToRag(
  profile: SuperadminSecurityProfileWireData,
): string {
  const lines = [
    '# Superadmin Account Security',
    `- **Role:** ${profile.role}`,
    `- **Email:** ${maskEmail(profile.email)}`,
    `- **Phone:** ${profile.phone ? maskPhone(profile.phone) : 'Not set'}`,
    `- **2FA Enabled:** ${profile.twoFactorEnabled ? 'Yes' : 'No'}`,
    `- **Last Login:** ${profile.lastLoginAt}`,
  ];
  return lines.join('\n');
}
