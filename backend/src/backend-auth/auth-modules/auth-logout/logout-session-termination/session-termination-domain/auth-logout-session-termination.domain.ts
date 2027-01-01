// RESPONSIBILITY: Pure domain entity representing a session revocation outcome (zero NestJS/TypeORM coupling, Rule 78).
// FLOW: AuthLogoutMapper -> AuthLogoutRevocationDomain -> orchestrator/logging summaries.

/** Immutable domain object summarizing a completed logout revocation action. */
export class AuthLogoutRevocationDomain {
  constructor(
    public readonly sessionId: string | null,
    public readonly revoked: boolean,
    public readonly occurredAt: Date,
  ) {}

  /** True when an existing verified device session was actively revoked in MASTER_DB. */
  isSessionTerminated(): boolean {
    return this.revoked && this.sessionId !== null;
  }
}
