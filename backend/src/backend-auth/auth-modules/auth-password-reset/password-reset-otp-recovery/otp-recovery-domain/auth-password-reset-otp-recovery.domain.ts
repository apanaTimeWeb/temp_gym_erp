// RESPONSIBILITY: Pure domain rules for OTP password reset lifecycle with zero ORM or framework imports (Rule 0A.2 & 34).
// FLOW: Invoked by AuthPasswordResetOrchestratorService to enforce expiry, attempt ceilings, and non-enumerating transport.

import { AUTH_PASSWORD_RESET_POLICY } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-constants/auth-password-reset-otp-recovery.constants';

import type {
  PasswordResetChallengeRow,
  PasswordResetTransport,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';

/** Checks whether a challenge or grant has expired or already been consumed. */
export function isChallengeInactive(
  row: PasswordResetChallengeRow | null,
  nowMs: number,
): boolean {
  if (!row || row.consumedAt !== null) {
    return true;
  }
  return row.expiresAt.getTime() <= nowMs;
}

/** Checks whether a challenge has exhausted allowed OTP verification attempts. */
export function hasExceededOtpAttempts(attempts: number): boolean {
  return attempts >= AUTH_PASSWORD_RESET_POLICY.MAX_OTP_ATTEMPTS;
}

/**
 * Resolves the uniform public transport descriptor strictly from server configuration.
 * NEVER depends on whether the submitted email exists (prevents account enumeration).
 */
export function resolveConfiguredTransport(
  isSmtpConfigured: boolean,
  isProduction: boolean,
): PasswordResetTransport {
  if (isSmtpConfigured) {
    return 'smtp';
  }
  return isProduction ? 'none' : 'dev_sink';
}
