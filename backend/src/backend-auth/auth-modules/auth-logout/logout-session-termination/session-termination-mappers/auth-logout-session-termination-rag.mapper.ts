// RESPONSIBILITY: Projects logout revocation summaries into PII-free markdown for RAG indexing (Rule 117).
// FLOW: Domain summary -> AuthLogoutSessionTerminationRagMapper -> markdown string (zero tokens/emails/IPs).

import type { AuthLogoutRevocationDomain } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-domain/auth-logout-session-termination.domain';

/** Pure RAG markdown projection ensuring secrets, tokens, and PII are never emitted. */
export class AuthLogoutSessionTerminationRagMapper {
  /** Formats a redacted revocation outcome into compact markdown. */
  static toMarkdown(domain: AuthLogoutRevocationDomain): string {
    const status = domain.isSessionTerminated() ? 'REVOKED' : 'NO_ACTIVE_SESSION';
    const sessionRef = domain.sessionId ?? 'none';
    return `# Logout Revocation\n- Status: ${status}\n- Session: ${sessionRef}\n- At: ${domain.occurredAt.toISOString()}\n`;
  }
}
