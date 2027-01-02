// RESPONSIBILITY: Maps OTP password reset domain outputs to safe public DTO payloads (Rule 0A.2 & 34).
// FLOW: Orchestrator -> AuthPasswordResetOtpRecoveryMapper -> Controller -> ApiSuccess<T>.

import type {
  PasswordResetRequestPayload,
  PasswordResetTransport,
  PasswordResetVerifyPayload,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';

/** Pure mapper preventing leakage of internal challenge IDs, hashes, or user IDs. */
export class AuthPasswordResetOtpRecoveryMapper {
  /** Maps configured transport into public request response payload. */
  static toRequestPayload(transport: PasswordResetTransport): PasswordResetRequestPayload {
    return { transport };
  }

  /** Maps issued short-lived reset token into public verify response payload. */
  static toVerifyPayload(resetToken: string, expiresInSeconds: number): PasswordResetVerifyPayload {
    return { resetToken, expiresInSeconds };
  }
}
