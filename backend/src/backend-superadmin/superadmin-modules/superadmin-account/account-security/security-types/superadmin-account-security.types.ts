// RESPONSIBILITY: Local TypeScript wire & persistence interfaces for account-security (Rule 4).
// FLOW: Repositories -> Mappers -> Orchestrator -> CommandController (matches SuperadminAccountProfileDataSchema 1:1).

/** Wire response data returned by PATCH /api/v1/superadmin/profile/2fa (matches SuperadminAccountProfileDataSchema 1:1). */
export interface SuperadminSecurityProfileWireData {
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

/** Internal credential row used strictly inside account-security services (NEVER serialized). */
export interface SuperadminSecurityCredentialRow {
  readonly id: string;
  readonly password_hash: string;
  readonly mfa_enabled: boolean;
  readonly mfa_secret_encrypted?: string | null;
}

/** Raw profile join projection used solely to serialize the authoritative 2FA response. */
export interface RawSuperadminSecurityProfileRow {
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

/** Command outcome returned by Orchestrator exposing whether Rule 103 replay occurred. */
export interface SuperadminSecurityCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: T; requestId: string };
}
