// RESPONSIBILITY: Pure domain object representing trainer security posture with zero ORM imports (Rule 89).
// FLOW: Mapper converts RawTrainerSecurityPostureRow -> TrainerSecurityPostureDomain -> Wire DTO / RAG Markdown.

/** Pure domain model for trainer account security posture (decoupled from TypeORM entities). */
export class TrainerSecurityPostureDomain {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly mfaEnabled: boolean,
    public readonly accountActive: boolean,
    public readonly activeSessionCount: number,
    public readonly passwordLastUpdatedAt: string,
  ) {}

  /** Evaluates whether multiple concurrent active sessions exist beyond the current device. */
  hasOtherActiveSessions(): boolean {
    return this.activeSessionCount > 1;
  }
}
