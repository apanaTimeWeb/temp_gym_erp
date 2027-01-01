/**
 * Maps Auth machine error codes to module-owned user-safe messages.
 * @description Never renders upstream-provided message text; unknown codes use the localized unavailable fallback.
 * @dependencies AuthApiError, AuthErrorConstants, and Login translation-key types.
 * @edge-case Missing, malformed, or unrecognized error codes never expose raw transport details.
 */
import { AuthApiError } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/api/AuthLoginCredentialsAndDemoAccessApiError';

import { AuthErrorConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessErrorConstants';

import { AuthLoginFormTranslationKeys } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

import type { AuthLoginFormTranslationKey, AuthLoginFormTranslator } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';

const SAFE_TRANSLATION_KEYS_BY_CODE: Readonly<Record<string, AuthLoginFormTranslationKey>> = {
  [AuthErrorConstants.CODE.INVALID_REQUEST]: AuthLoginFormTranslationKeys.ERROR_INVALID_REQUEST,
  [AuthErrorConstants.CODE.INVALID_INPUT]: AuthLoginFormTranslationKeys.ERROR_INVALID_INPUT,
  [AuthErrorConstants.CODE.BACKEND_REJECTED]: AuthLoginFormTranslationKeys.ERROR_INVALID_CREDENTIALS,
  [AuthErrorConstants.CODE.ACCOUNT_INACTIVE]: AuthLoginFormTranslationKeys.ERROR_ACCOUNT_INACTIVE,
  [AuthErrorConstants.CODE.ACCOUNT_LOCKED]: AuthLoginFormTranslationKeys.ERROR_ACCOUNT_LOCKED,
  [AuthErrorConstants.CODE.RATE_LIMITED]: AuthLoginFormTranslationKeys.ERROR_RATE_LIMITED,
  [AuthErrorConstants.CODE.IDEMPOTENCY_REQUIRED]: AuthLoginFormTranslationKeys.ERROR_IDEMPOTENCY_REQUIRED,
  [AuthErrorConstants.CODE.IDEMPOTENCY_CONFLICT]: AuthLoginFormTranslationKeys.ERROR_IDEMPOTENCY_CONFLICT,
  [AuthErrorConstants.CODE.DEMO_DISABLED]: AuthLoginFormTranslationKeys.ERROR_DEMO_DISABLED,
  [AuthErrorConstants.CODE.DEMO_INVALID_ROLE]: AuthLoginFormTranslationKeys.ERROR_DEMO_INVALID_ROLE,
  [AuthErrorConstants.CODE.UPSTREAM_UNAVAILABLE]: AuthLoginFormTranslationKeys.ERROR_UPSTREAM_UNAVAILABLE,
  [AuthErrorConstants.CODE.RESPONSE_UNREADABLE]: AuthLoginFormTranslationKeys.ERROR_UPSTREAM_UNAVAILABLE,
  [AuthErrorConstants.CODE.RESPONSE_INVALID]: AuthLoginFormTranslationKeys.ERROR_UPSTREAM_UNAVAILABLE,
};

const SAFE_ENGLISH_MESSAGES_TO_KEY: Readonly<Record<string, AuthLoginFormTranslationKey>> = {
  [AuthErrorConstants.MESSAGE.INVALID_REQUEST]: AuthLoginFormTranslationKeys.ERROR_INVALID_REQUEST,
  [AuthErrorConstants.MESSAGE.INVALID_INPUT]: AuthLoginFormTranslationKeys.ERROR_INVALID_INPUT,
  [AuthErrorConstants.MESSAGE.INVALID_CREDENTIALS]: AuthLoginFormTranslationKeys.ERROR_INVALID_CREDENTIALS,
  [AuthErrorConstants.MESSAGE.ACCOUNT_INACTIVE]: AuthLoginFormTranslationKeys.ERROR_ACCOUNT_INACTIVE,
  [AuthErrorConstants.MESSAGE.ACCOUNT_LOCKED]: AuthLoginFormTranslationKeys.ERROR_ACCOUNT_LOCKED,
  [AuthErrorConstants.MESSAGE.RATE_LIMITED]: AuthLoginFormTranslationKeys.ERROR_RATE_LIMITED,
  [AuthErrorConstants.MESSAGE.IDEMPOTENCY_REQUIRED]: AuthLoginFormTranslationKeys.ERROR_IDEMPOTENCY_REQUIRED,
  [AuthErrorConstants.MESSAGE.IDEMPOTENCY_CONFLICT]: AuthLoginFormTranslationKeys.ERROR_IDEMPOTENCY_CONFLICT,
  [AuthErrorConstants.MESSAGE.DEMO_DISABLED]: AuthLoginFormTranslationKeys.ERROR_DEMO_DISABLED,
  [AuthErrorConstants.MESSAGE.DEMO_INVALID_ROLE]: AuthLoginFormTranslationKeys.ERROR_DEMO_INVALID_ROLE,
  [AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE]: AuthLoginFormTranslationKeys.ERROR_UPSTREAM_UNAVAILABLE,
};

export const AuthLoginErrorMessageUtilities = {
  /**
   * Converts an Auth failure into a safe localized user-visible message.
   * @param error Unknown mutation failure received from the Login mutation boundary.
   * @param translate Active Login translation function used for all error and fallback messages.
   */
  getSafeMessage(error: unknown, translate: AuthLoginFormTranslator): string {
    if (error instanceof AuthApiError) {
      if (
        error.errorCode === AuthErrorConstants.CODE.BACKEND_REJECTED
        && error.message
        && error.message !== AuthErrorConstants.MESSAGE.INVALID_CREDENTIALS
        && !/(internal|stack|secret|private|detail)/i.test(error.message)
      ) {
        return error.message;
      }
      const translationKey = error.errorCode && Object.hasOwn(SAFE_TRANSLATION_KEYS_BY_CODE, error.errorCode)
        ? SAFE_TRANSLATION_KEYS_BY_CODE[error.errorCode]
        : undefined;
      if (translationKey) return translate(translationKey);
      if (error.message && Object.hasOwn(SAFE_ENGLISH_MESSAGES_TO_KEY, error.message)) {
        return translate(SAFE_ENGLISH_MESSAGES_TO_KEY[error.message]!);
      }
    }
    return translate(AuthLoginFormTranslationKeys.ERROR_UNAVAILABLE);
  },
} as const;
