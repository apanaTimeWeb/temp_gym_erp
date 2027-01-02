// RESPONSIBILITY: Orchestrates the public Login visual composition via the exact GymSmartLogin UI component wired to ERP auth mutations.
'use client';

import { useCallback, useRef } from 'react';

import { useTranslations } from 'next-intl';

import { useRouter } from 'next/navigation';

import { env } from '@/config/env';

import GymSmartLogin from '@/components/gymsmart/GymSmartLogin';

import { LoginSubmissionError, type DemoRole, type LoginInput } from '@/components/gymsmart/auth';

import { AuthApiError } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/api/AuthLoginCredentialsAndDemoAccessApiError';

import { AuthClientRuntimeConfig } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessClientRuntimeConfig';

import type { AuthLoginDemoRole } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';

import AuthLoginErrorBoundary from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary';

import { useAuthLoginMutation } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/hooks/useAuthLoginCredentialsAndDemoAccessLoginMutation';

import { AuthIdempotencyFingerprintUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessIdempotencyFingerprintUtilities';

import { AuthLoginErrorMessageUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessLoginErrorMessageUtilities';

import { AuthRoleRedirectUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessRoleRedirectUtilities';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    // The fixed 16-byte buffer always contains these positions.
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  throw new Error('Secure request identity unavailable');
}

/**
 * Composes the Login view using the canonical GymSmartLogin presentation component connected to ERP Auth API mutations.
 * @description Uses the exact split obsidian design & asset structure while preserving same-origin session cookies and role redirects.
 * @dependencies GymSmartLogin, useAuthLoginMutation, AuthRoleRedirectUtilities.
 */
export default function AuthLoginMain() {
  const router = useRouter();
  const t = useTranslations('AUTH_LOGIN');
  const { mutateCredentials, mutateDemoRole } = useAuthLoginMutation();
  const credentialIntentRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const demoIntentRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const navigateToDashboard = useCallback((redirectTarget: string | null) => {
    if (!redirectTarget) throw new Error(t('ERRORS.UNAVAILABLE'));
    if (typeof window !== 'undefined' && env.NODE_ENV !== 'test') {
      window.location.assign(redirectTarget);
      return;
    }
    router.replace(redirectTarget);
  }, [router, t]);

  const handleSignIn = useCallback(async ({ email, password }: LoginInput): Promise<void> => {
    const fingerprint = await AuthIdempotencyFingerprintUtilities.forLogin({ email, password });
    const idempotencyKey = credentialIntentRef.current?.fingerprint === fingerprint
      ? credentialIntentRef.current.key
      : createIdempotencyKey();
    credentialIntentRef.current = { fingerprint, key: idempotencyKey };
    demoIntentRef.current = null;
    try {
      const result = await mutateCredentials({ email, password }, idempotencyKey);
      credentialIntentRef.current = null;
      navigateToDashboard(AuthRoleRedirectUtilities.getDashboardRoute(result.role));
    } catch (error) {
      const safeMessage = AuthLoginErrorMessageUtilities.getSafeMessage(error, t);
      if (error instanceof AuthApiError && error.validationErrors?.length) {
        throw new LoginSubmissionError(safeMessage, error.validationErrors);
      }
      throw new Error(safeMessage);
    }
  }, [mutateCredentials, navigateToDashboard, t]);

  const handleDemoLogin = useCallback(async (role: DemoRole): Promise<void> => {
    const authRole = role.toUpperCase() as AuthLoginDemoRole;
    const fingerprint = AuthIdempotencyFingerprintUtilities.forDemoRole(authRole);
    const idempotencyKey = demoIntentRef.current?.fingerprint === fingerprint
      ? demoIntentRef.current.key
      : createIdempotencyKey();
    demoIntentRef.current = { fingerprint, key: idempotencyKey };
    credentialIntentRef.current = null;
    try {
      const result = await mutateDemoRole(authRole, idempotencyKey);
      demoIntentRef.current = null;
      navigateToDashboard(AuthRoleRedirectUtilities.getDashboardRoute(result.role));
    } catch (error) {
      throw new Error(AuthLoginErrorMessageUtilities.getSafeMessage(error, t));
    }
  }, [mutateDemoRole, navigateToDashboard, t]);

  return (
    <AuthLoginErrorBoundary>
      <GymSmartLogin
        homeHref="/"
        ribbonSrc="/images/gymsmart-ribbon.png"
        showQuickAccess={AuthClientRuntimeConfig.isLoginDemoEnabled()}
        onSignIn={handleSignIn}
        onDemoLogin={handleDemoLogin}
      />
    </AuthLoginErrorBoundary>
  );
}
