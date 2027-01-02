// RESPONSIBILITY: Declares strict TypeScript types for the 3-step OTP password reset flow.
// DATA FLOW: Shared strictly inside password_reset_otp_recovery.

import type { AUTH_PASSWORD_RESET_STEPS } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/constants/auth_password_reset.constants';

export type AuthPasswordResetStep =
  (typeof AUTH_PASSWORD_RESET_STEPS)[keyof typeof AUTH_PASSWORD_RESET_STEPS];

export type PasswordResetTransport = 'smtp' | 'dev_sink' | 'none';

export interface PasswordResetRequestData {
  readonly transport: PasswordResetTransport;
}

export interface PasswordResetVerifyData {
  readonly resetToken: string;
  readonly expiresInSeconds: number;
}

export interface AuthPasswordResetActionResult<T> {
  readonly ok: boolean;
  readonly data: T | null;
  readonly message: string;
  readonly errorCode?: string;
}
