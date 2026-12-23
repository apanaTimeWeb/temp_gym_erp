// RESPONSIBILITY: Maps verified logout targets and outcomes to domain models (zero DB/HTTP coupling, Rule 78).
// FLOW: Orchestrator -> AuthLogoutSessionTerminationMapper -> AuthLogoutRevocationDomain / envelope.

import { AuthLogoutRevocationDomain } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-domain/auth-logout-session-termination.domain';

/** Pure mapper translating session revocation state into domain representations. */
export class AuthLogoutSessionTerminationMapper {
  /** Constructs an immutable revocation domain summary. */
  static toDomain(sessionId: string | null, revoked: boolean): AuthLogoutRevocationDomain {
    return new AuthLogoutRevocationDomain(sessionId, revoked, new Date());
  }
}
