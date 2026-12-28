// RESPONSIBILITY: Local RAG Markdown projection for GET /api/v1/trainer/trainer_profile/security?format=rag with PII masking (Rules 35, 117).
// FLOW: ResponseInterceptor detects @RagResponse -> mapSecurityPostureToRag(data) -> text/markdown; charset=utf-8.

import { maskEmail } from '@/core/utils/sanitization.utils';

import type { TrainerSecurityPostureWireData } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';

/**
 * Formats trainer security posture as safe RAG markdown.
 * PII Notice: Masks email via maskEmail(); never emits password hashes, salts, or tokens (Rule 117).
 */
export function mapSecurityPostureToRag(data: TrainerSecurityPostureWireData): string {
  return [
    '# Trainer Account Security Posture',
    '',
    `- **Account ID:** ${data.id}`,
    `- **Sign-in Email:** ${maskEmail(data.email)}`,
    `- **Account Active:** ${data.accountActive ? 'Yes' : 'No'}`,
    `- **MFA Enabled:** ${data.mfaEnabled ? 'Yes' : 'No'}`,
    `- **Active Device Sessions:** ${data.activeSessionCount}`,
    `- **Credentials Last Updated (UTC):** ${data.passwordLastUpdatedAt}`,
  ].join('\n');
}
