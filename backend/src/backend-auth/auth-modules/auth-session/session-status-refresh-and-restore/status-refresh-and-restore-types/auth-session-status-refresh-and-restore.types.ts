// RESPONSIBILITY: Declares local TypeScript interfaces for /auth/me and /auth/refresh payloads (Rule 4).
// FLOW: ReadRepo/WriteRepo -> SessionService -> Query/Command controllers.

import type { UserRole } from '@/core/constants/auth.roles.constants';

/** Authorized gym/branch context option returned by GET /api/v1/auth/me for multi-branch/gym switching. */
export interface AuthSessionContextOption {
  readonly gymId: string;
  readonly gymName: string;
  readonly branchId?: string;
  readonly branchName?: string;
  readonly role: UserRole;
  readonly isPrimary: boolean;
}

/** Sanitized authenticated user returned by GET /api/v1/auth/me (matches AuthUserSchema 1:1). */
export interface AuthSessionPublicUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly branchName?: string;
  readonly availableContexts?: readonly AuthSessionContextOption[];
  readonly permissions?: readonly string[];
  readonly isGhost?: boolean;
  readonly ghostGymName?: string;
  readonly ghostGymCode?: string;
  readonly impersonationSessionId?: string;
}

/** Response payload returned by POST /api/v1/auth/switch-context. */
export interface AuthSessionSwitchContextPayload {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly user: AuthSessionPublicUser;
}

/** Active ghost-login metadata looked up strictly from MASTER_DB.platform_impersonation_sessions (F-007). */
export interface ActiveImpersonationMeta {
  readonly impersonationSessionId: string;
  readonly targetGymId: string;
  readonly gymName: string;
  readonly gymCode: string;
}

/** Rotated token pair returned by POST /api/v1/auth/refresh (matches AuthBackendRefreshDataSchema 1:1). */
export interface AuthSessionRefreshPayload {
  readonly accessToken: string;
  readonly refreshToken: string;
}

/** Command outcome exposing whether refresh hit a stored Rule 103 Idempotency-Key. */
export interface AuthSessionRefreshCommandResult {
  readonly replayed: boolean;
  readonly payload: AuthSessionRefreshPayload;
}

/** Internal refresh token lookup row (NEVER expose tokenHash). */
export interface StoredRefreshTokenRow {
  readonly id: string;
  readonly sessionId: string;
  readonly tokenFamilyId: string;
  readonly expiresAt: Date;
  readonly rotatedAt: Date | null;
  readonly reusedAt: Date | null;
  readonly userId: string;
  readonly role: UserRole;
  readonly gymId: string | null;
  readonly branchId: string | null;
  readonly permVersion: number;
  readonly sessionRevokedAt: Date | null;
}
