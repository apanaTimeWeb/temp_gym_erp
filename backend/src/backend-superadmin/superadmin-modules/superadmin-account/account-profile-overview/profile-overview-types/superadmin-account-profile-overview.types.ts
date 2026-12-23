// RESPONSIBILITY: Local TypeScript wire & persistence interfaces for account-profile-overview (Rule 4).
// FLOW: Repositories -> Mappers -> Orchestrator -> Controllers (matches SuperadminAccountProfileDataSchema 1:1).

/** Wire response payload matching frontend SuperadminAccountProfileDataSchema 1:1. */
export interface SuperadminAccountProfileWireData {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone?: string;
  readonly timezone?: string;
  readonly language?: string;
  readonly role: 'SUPERADMIN';
  readonly avatarUrl?: string;
  readonly lastLoginAt: string;
  readonly createdAt: string;
  readonly twoFactorEnabled: boolean;
}

/** Raw row projection returned from MASTER_DB parameterized join query. */
export interface RawSuperadminProfileRow {
  readonly id: string;
  readonly full_name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly mfa_enabled: boolean;
  readonly created_at: Date | string;
  readonly timezone: string | null;
  readonly language: string | null;
  readonly avatar_url: string | null;
  readonly last_login_at: Date | string | null;
}

/** Sanitized persistence input for PATCH /api/v1/superadmin/profile. */
export interface UpdateSuperadminProfilePersistenceInput {
  readonly userId: string;
  readonly name: string;
  readonly phone: string;
  readonly timezone?: string;
  readonly language?: string;
  readonly correlationId: string;
  readonly ipAddress: string | null;
}

/** Command outcome returned by Orchestrator indicating fresh run vs idempotent replay. */
export interface SuperadminProfileCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: T; requestId: string };
}
