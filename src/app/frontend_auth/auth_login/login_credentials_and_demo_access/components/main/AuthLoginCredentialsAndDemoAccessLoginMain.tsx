// RESPONSIBILITY: Orchestrates the public Login visual composition via the exact GymSmartLogin UI component wired to ERP auth mutations.
'use client';

import { useCallback } from 'react';

import { useTranslations } from 'next-intl';

import { useRouter } from 'next/navigation';

import GymSmartLogin from '@/components/gymsmart/GymSmartLogin';

import type { DemoRole, LoginInput } from '@/components/gymsmart/auth';

import type { AuthRole } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessContracts';

import AuthLoginErrorBoundary from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary';




import { useAuthLoginMutation } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/hooks/useAuthLoginCredentialsAndDemoAccessLoginMutation';


import { AuthLoginErrorMessageUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessLoginErrorMessageUtilities';

import { AuthRoleRedirectUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessRoleRedirectUtilities';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = Math.floor(Math.random() * 16);
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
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

  const navigateToDashboard = useCallback((redirectTarget: string | null) => {
    if (!redirectTarget) throw new Error(t('ERRORS.UNAVAILABLE'));
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'test') {
      window.location.assign(redirectTarget);
      return;
    }
    router.replace(redirectTarget);
  }, [router, t]);

  const handleSignIn = useCallback(async ({ email, password }: LoginInput): Promise<void> => {
    try {
      const result = await mutateCredentials({ email, password }, createIdempotencyKey());
      navigateToDashboard(AuthRoleRedirectUtilities.getDashboardRoute(result.role));
    } catch (error) {
      throw new Error(AuthLoginErrorMessageUtilities.getSafeMessage(error, t));
    }
  }, [mutateCredentials, navigateToDashboard, t]);

  const handleDemoLogin = useCallback(async (role: DemoRole): Promise<void> => {
    try {
      const authRole = role.toUpperCase() as AuthRole;
      const result = await mutateDemoRole(authRole, createIdempotencyKey());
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
        onSignIn={handleSignIn}
        onDemoLogin={handleDemoLogin}
      />
    </AuthLoginErrorBoundary>
  );
}
