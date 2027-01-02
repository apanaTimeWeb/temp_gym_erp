// RESPONSIBILITY: API client for 3-step OTP password reset using canonical apiFetch<T> and Zod boundary validation.
// DATA FLOW: useAuthPasswordResetFlow -> auth_password_reset.api.ts -> @/lib/api apiFetch -> /api/v1/auth/password-reset/*.

import { apiFetch } from '@/lib/api';

import { AUTH_PASSWORD_RESET_API } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/config/auth_password_reset.url_config';
import {
  confirmResetResponseDataSchema,
  requestResetResponseDataSchema,
  verifyOtpResponseDataSchema,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/schemas/auth_password_reset.schemas';

import type {
  PasswordResetRequestData,
  PasswordResetVerifyData,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/types/auth_password_reset.types';
import type { ApiResponse } from '@/lib/api';

/** Generates an RFC-4122 UUIDv4 idempotency key per confirmed user intent (Rule 8). */
export function createPasswordResetIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 15) | 64;
  bytes[8] = (bytes[8]! & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Step 1: Requests a 6-digit password reset OTP with non-enumerating backend response. */
export async function requestPasswordResetOtp(
  email: string,
  idempotencyKey: string,
): Promise<ApiResponse<PasswordResetRequestData>> {
  return apiFetch<PasswordResetRequestData>(AUTH_PASSWORD_RESET_API.REQUEST, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
    dataSchema: requestResetResponseDataSchema,
  });
}

/** Step 2: Verifies 6-digit OTP and receives a short-lived single-use reset token. */
export async function verifyPasswordResetOtp(
  email: string,
  otpCode: string,
  idempotencyKey: string,
): Promise<ApiResponse<PasswordResetVerifyData>> {
  return apiFetch<PasswordResetVerifyData>(AUTH_PASSWORD_RESET_API.VERIFY, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ email: email.trim().toLowerCase(), otpCode: otpCode.trim() }),
    dataSchema: verifyOtpResponseDataSchema,
  });
}

/** Step 3: Sets the new password and revokes active device sessions atomically. */
export async function confirmPasswordReset(
  email: string,
  resetToken: string,
  newPassword: string,
  idempotencyKey: string,
): Promise<ApiResponse<null>> {
  return apiFetch<null>(AUTH_PASSWORD_RESET_API.CONFIRM, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      resetToken,
      newPassword,
    }),
    dataSchema: confirmResetResponseDataSchema,
  });
}
