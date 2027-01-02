// RESPONSIBILITY: Declares local TypeScript interfaces for auth-login identities, memberships, and responses (Rule 4).
// FLOW: ReadRepo/WriteRepo -> LoginService -> LoginCommandController -> AuthBackendLoginResponseSchema.

import type { UserRole } from '@/core/constants/auth.roles.constants';

/** Public sanitized user object matching frontend AuthUserSchema 1:1 (zero secrets/hashes). */
export interface AuthLoginPublicUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly tenantId?: string;
}

/** Payload returned inside ApiSuccess.data for POST /api/v1/auth/login (matches AuthBackendLoginDataSchema 1:1). */
export interface AuthLoginResponsePayload {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly user: AuthLoginPublicUser;
}

/** Command outcome exposing whether the login intent hit a stored Rule 103 Idempotency-Key. */
export interface AuthLoginCommandResult {
  readonly replayed: boolean;
  readonly payload: AuthLoginResponsePayload;
}

/** Active tenant membership binding a global user to a gym/branch and role. */
export interface AuthUserMembershipProjection {
  readonly membershipId: string;
  readonly userId: string;
  readonly gymId: string | null;
  readonly branchId: string | null;
  readonly role: UserRole;
  readonly permVersion: number;
  readonly isPrimary: boolean;
}

/** Internal credential lookup record (NEVER serialized outside auth-login services). */
export interface AuthUserCredentialRecord {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly fullName: string;
  readonly mfaEnabled: boolean;
  readonly mfaSecretEncrypted?: string | null;
  readonly isActive: boolean;
  readonly memberships: readonly AuthUserMembershipProjection[];
}
