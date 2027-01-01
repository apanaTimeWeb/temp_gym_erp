// RESPONSIBILITY: Pure domain model for device sessions without ORM imports (Rule 89).
// FLOW: SessionMapper converts entity <-> domain model.

/** Pure device session domain model (zero TypeORM imports). */
export interface AuthDeviceSessionDomainModel {
  readonly id: string;
  readonly userId: string;
  readonly deviceLabel: string | null;
  readonly platform: string;
  readonly appVersion: string | null;
  readonly revokedAt: Date | null;
  readonly createdAt: Date;
}
