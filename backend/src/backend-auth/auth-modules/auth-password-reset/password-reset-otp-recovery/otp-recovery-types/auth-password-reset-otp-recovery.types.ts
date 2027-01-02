// RESPONSIBILITY: Declares strict TypeScript interfaces for auth-password-reset/password-reset-otp-recovery (Rule 62).
// FLOW: Shared strictly inside this sub-module across controller, orchestrator, repositories, mapper, and tests.

/** Transport label returned uniformly regardless of account existence (zero enumeration). */
export type PasswordResetTransport = 'smtp' | 'dev_sink' | 'none';

/** Payload returned by POST /api/v1/auth/password-reset/request. */
export interface PasswordResetRequestPayload {
  readonly transport: PasswordResetTransport;
}

/** Payload returned by POST /api/v1/auth/password-reset/verify. */
export interface PasswordResetVerifyPayload {
  readonly resetToken: string;
  readonly expiresInSeconds: number;
}

/** Active user projection read from MASTER_DB.users. */
export interface ActiveResetUserRow {
  readonly id: string;
  readonly email: string;
}

/** Active challenge/grant row projected from MASTER_DB.auth_password_reset_challenges. */
export interface PasswordResetChallengeRow {
  readonly id: string;
  readonly userId: string;
  readonly emailHash: string;
  readonly otpHash: string | null;
  readonly resetTokenHash: string | null;
  readonly attempts: number;
  readonly expiresAt: Date;
  readonly consumedAt: Date | null;
}

/** Input persisted when creating a fresh OTP challenge in MASTER_DB. */
export interface CreateOtpChallengeInput {
  readonly userId: string;
  readonly emailHash: string;
  readonly otpHash: string;
  readonly expiresAt: Date;
}

/** Input persisted when completing password reset atomically inside UnitOfWork. */
export interface CompletePasswordResetInput {
  readonly challengeId: string;
  readonly userId: string;
  readonly passwordHash: string;
  readonly correlationId: string;
  readonly ipAddress: string | null;
}
