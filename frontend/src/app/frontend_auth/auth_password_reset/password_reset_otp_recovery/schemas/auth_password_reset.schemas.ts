// RESPONSIBILITY: Zod v4 schemas mirroring backend AuthPasswordReset DTO bounds and response payloads.
// DATA FLOW: Used by react-hook-form zodResolver and apiFetch boundary validation.

import { z } from 'zod';

import { AUTH_PASSWORD_RESET_LIMITS } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/constants/auth_password_reset.constants';

export const requestResetFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'VALIDATION.EMAIL_REQUIRED')
    .email('VALIDATION.EMAIL_INVALID')
    .max(AUTH_PASSWORD_RESET_LIMITS.EMAIL_MAX_LENGTH, 'VALIDATION.EMAIL_INVALID'),
});

export const verifyOtpFormSchema = z.object({
  otpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'VALIDATION.OTP_INVALID'),
});

export const confirmResetFormSchema = z
  .object({
    newPassword: z
      .string()
      .min(AUTH_PASSWORD_RESET_LIMITS.PASSWORD_MIN_LENGTH, 'VALIDATION.PASSWORD_MIN')
      .max(AUTH_PASSWORD_RESET_LIMITS.PASSWORD_MAX_LENGTH, 'VALIDATION.PASSWORD_MAX'),
    confirmPassword: z.string().min(1, 'VALIDATION.CONFIRM_REQUIRED'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'VALIDATION.PASSWORD_MISMATCH',
  });

export const requestResetResponseDataSchema = z.object({
  transport: z.enum(['smtp', 'dev_sink', 'none']),
});

export const verifyOtpResponseDataSchema = z.object({
  resetToken: z
    .string()
    .min(AUTH_PASSWORD_RESET_LIMITS.RESET_TOKEN_MIN_LENGTH)
    .max(AUTH_PASSWORD_RESET_LIMITS.RESET_TOKEN_MAX_LENGTH),
  expiresInSeconds: z.number().int().positive(),
});

export const confirmResetResponseDataSchema = z.null();

export type RequestResetFormValues = z.infer<typeof requestResetFormSchema>;
export type VerifyOtpFormValues = z.infer<typeof verifyOtpFormSchema>;
export type ConfirmResetFormValues = z.infer<typeof confirmResetFormSchema>;
