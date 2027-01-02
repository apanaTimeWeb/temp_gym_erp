// RESPONSIBILITY: Encapsulates 3-step password reset state, idempotency keys, and safe localized error handling.
// DATA FLOW: AuthPasswordResetMain -> useAuthPasswordResetFlow -> auth_password_reset.api.ts.
'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import {
  confirmPasswordReset,
  createPasswordResetIdempotencyKey,
  requestPasswordResetOtp,
  verifyPasswordResetOtp,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/api/auth_password_reset.api';
import {
  AUTH_PASSWORD_RESET_ERROR_CODES,
  AUTH_PASSWORD_RESET_STEPS,
} from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/constants/auth_password_reset.constants';

import type { AuthPasswordResetStep } from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/types/auth_password_reset.types';

export interface AuthPasswordResetFlowState {
  step: AuthPasswordResetStep;
  email: string;
  busy: boolean;
  errorMsg: string;
  infoMsg: string;
  submitEmail: (email: string) => Promise<void>;
  submitOtp: (otpCode: string) => Promise<void>;
  submitNewPassword: (newPassword: string) => Promise<void>;
  resetToStart: () => void;
}

export function useAuthPasswordResetFlow(): AuthPasswordResetFlowState {
  const t = useTranslations('AUTH_PASSWORD_RESET');
  const [step, setStep] = useState<AuthPasswordResetStep>(AUTH_PASSWORD_RESET_STEPS.REQUEST);
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const intentKeysRef = useRef<Partial<Record<AuthPasswordResetStep, string>>>({});

  const getOrCreateKey = (intent: AuthPasswordResetStep): string => {
    const existing = intentKeysRef.current[intent];
    if (existing) return existing;
    const created = createPasswordResetIdempotencyKey();
    intentKeysRef.current[intent] = created;
    return created;
  };

  const resolveSafeError = (errorCode?: string, fallbackKey = 'ERRORS.GENERIC'): string => {
    if (errorCode === AUTH_PASSWORD_RESET_ERROR_CODES.OTP_INVALID) return t('ERRORS.OTP_INVALID');
    if (errorCode === AUTH_PASSWORD_RESET_ERROR_CODES.TOKEN_INVALID) return t('ERRORS.TOKEN_INVALID');
    if (errorCode === AUTH_PASSWORD_RESET_ERROR_CODES.RATE_LIMITED) return t('ERRORS.RATE_LIMITED');
    if (errorCode === AUTH_PASSWORD_RESET_ERROR_CODES.NETWORK_ERROR) return t('ERRORS.NETWORK');
    return t(fallbackKey);
  };

  const submitEmail = async (rawEmail: string): Promise<void> => {
    if (busy) return;
    const normalized = rawEmail.trim().toLowerCase();
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      const res = await requestPasswordResetOtp(normalized, getOrCreateKey(AUTH_PASSWORD_RESET_STEPS.REQUEST));
      if (!res.success) {
        setErrorMsg(resolveSafeError(res.errorCode, 'ERRORS.REQUEST_FAILED'));
        return;
      }
      setEmail(normalized);
      setInfoMsg(t('MESSAGES.OTP_SENT'));
      delete intentKeysRef.current[AUTH_PASSWORD_RESET_STEPS.REQUEST];
      setStep(AUTH_PASSWORD_RESET_STEPS.VERIFY);
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (otpCode: string): Promise<void> => {
    if (busy) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await verifyPasswordResetOtp(email, otpCode, getOrCreateKey(AUTH_PASSWORD_RESET_STEPS.VERIFY));
      if (!res.success) {
        setErrorMsg(resolveSafeError(res.errorCode, 'ERRORS.OTP_INVALID'));
        return;
      }
      if (!res.data.resetToken) {
        setErrorMsg(resolveSafeError(undefined, 'ERRORS.OTP_INVALID'));
        return;
      }
      setResetToken(res.data.resetToken);
      delete intentKeysRef.current[AUTH_PASSWORD_RESET_STEPS.VERIFY];
      setStep(AUTH_PASSWORD_RESET_STEPS.CONFIRM);
    } finally {
      setBusy(false);
    }
  };

  const submitNewPassword = async (newPassword: string): Promise<void> => {
    if (busy) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await confirmPasswordReset(email, resetToken, newPassword, getOrCreateKey(AUTH_PASSWORD_RESET_STEPS.CONFIRM));
      if (!res.success) {
        setErrorMsg(resolveSafeError(res.errorCode, 'ERRORS.CONFIRM_FAILED'));
        return;
      }
      setInfoMsg(t('MESSAGES.RESET_DONE'));
      setResetToken('');
      intentKeysRef.current = {};
      setStep(AUTH_PASSWORD_RESET_STEPS.DONE);
    } finally {
      setBusy(false);
    }
  };

  const resetToStart = (): void => {
    setErrorMsg('');
    setInfoMsg('');
    setResetToken('');
    intentKeysRef.current = {};
    setStep(AUTH_PASSWORD_RESET_STEPS.REQUEST);
  };

  return { step, email, busy, errorMsg, infoMsg, submitEmail, submitOtp, submitNewPassword, resetToStart };
}
