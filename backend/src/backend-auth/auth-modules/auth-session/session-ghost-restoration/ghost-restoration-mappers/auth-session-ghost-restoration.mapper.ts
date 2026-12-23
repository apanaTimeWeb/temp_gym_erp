// RESPONSIBILITY: Pure mapper constructing ghost-session restoration domain objects (Rule 78).
// FLOW: Ghost orchestrator -> AuthSessionGhostRestorationMapper -> domain summary.

import { AuthGhostRestorationDomain } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-domain/auth-session-ghost-restoration.domain';

/** Pure mapper decoupling HTTP DTOs from ghost-restoration domain models. */
export class AuthSessionGhostRestorationMapper {
  /** Creates an immutable ghost-restoration audit summary. */
  static toDomain(actorUserId: string, reason?: string): AuthGhostRestorationDomain {
    return new AuthGhostRestorationDomain(actorUserId, reason?.trim() || null, new Date());
  }
}
