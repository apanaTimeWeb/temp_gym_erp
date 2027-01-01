// RESPONSIBILITY: Pure domain record representing a ghost-session restoration acknowledgement (Rule 78).
// FLOW: GhostMapper -> AuthGhostRestorationDomain -> stub response / future Wave 2 audit projection.

/** Immutable domain object for ghost-session exit events. */
export class AuthGhostRestorationDomain {
  constructor(
    public readonly actorUserId: string,
    public readonly reason: string | null,
    public readonly occurredAt: Date,
  ) {}
}
