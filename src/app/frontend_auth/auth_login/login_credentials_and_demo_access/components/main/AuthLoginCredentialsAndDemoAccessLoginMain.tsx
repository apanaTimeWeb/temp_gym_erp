// RESPONSIBILITY: Orchestrates the public Login visual composition via the exact GymSmartLogin UI component wired to ERP auth mutations.
'use client';

import { useCallback, useEffect, useState } from 'react';

import { useTranslations } from 'next-intl';

import { useRouter } from 'next/navigation';

import GymSmartLogin, { type DemoCredentialsMap } from '@/components/gymsmart/GymSmartLogin';

import type { DemoRole, LoginInput } from '@/components/gymsmart/auth';

import AuthLoginErrorBoundary from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary';

import { AuthUrlConfig } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/config/auth_login_credentials_and_demo_access.url_config';

import { AuthClientRuntimeConfig } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessClientRuntimeConfig';

import { AuthRoleConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessRoleConstants';

import { useAuthLoginMutation } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/hooks/useAuthLoginCredentialsAndDemoAccessLoginMutation';

import type { AuthLoginDemoRole } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';

import { AuthLoginErrorMessageUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessLoginErrorMessageUtilities';

import { AuthRoleRedirectUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessRoleRedirectUtilities';

const DEMO_ROLE_MAP: Record<DemoRole, AuthLoginDemoRole> = {
  superadmin: AuthRoleConstants.SUPERADMIN,
  admin: AuthRoleConstants.ADMIN,
  manager: AuthRoleConstants.MANAGER,
  trainer: AuthRoleConstants.TRAINER,
};

const VALID_DEMO_ROLES: readonly DemoRole[] = ['superadmin', 'admin', 'manager', 'trainer'];

const DEMO_CREDENTIALS: DemoCredentialsMap = {
  superadmin: { email: 'superadmin@gymsmart.com', password: 'DemoPassword123!' },
  admin: { email: 'admin@gymsmart.com', password: 'DemoPassword123!' },
  manager: { email: 'manager@gymsmart.com', password: 'DemoPassword123!' },
  trainer: { email: 'trainer@gymsmart.com', password: 'DemoPassword123!' },
};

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
 * @dependencies GymSmartLogin, useAuthLoginMutation, AuthUrlConfig, AuthRoleRedirectUtilities.
 */
export default function AuthLoginMain() {
  const router = useRouter();
  const t = useTranslations('AUTH_LOGIN');
  const { mutateCredentials, mutateDemoRole } = useAuthLoginMutation();
  const [initialRole, setInitialRole] = useState<DemoRole>('admin');
  const isDemoEnabled = AuthClientRuntimeConfig.isLoginDemoEnabled();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('role')?.toLowerCase() as DemoRole | undefined;
    if (param && VALID_DEMO_ROLES.includes(param)) {
      setInitialRole(param);
    }
  }, []);

  const navigateToDashboard = useCallback((redirectTarget: string | null) => {
    if (!redirectTarget) return;
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'test') {
      window.location.assign(redirectTarget);
      return;
    }
    router.replace(redirectTarget);
  }, [router]);

  const handleSignIn = useCallback(async ({ email, password }: LoginInput): Promise<void> => {
    try {
      const result = await mutateCredentials({ email, password }, createIdempotencyKey());
      navigateToDashboard(AuthRoleRedirectUtilities.getDashboardRoute(result.role));
    } catch (error) {
      throw new Error(AuthLoginErrorMessageUtilities.getSafeMessage(error, t));
    }
  }, [mutateCredentials, navigateToDashboard, t]);

  const handleDemo = useCallback(async (role: DemoRole): Promise<void> => {
    try {
      const result = await mutateDemoRole(DEMO_ROLE_MAP[role], createIdempotencyKey());
      navigateToDashboard(AuthRoleRedirectUtilities.getDashboardRoute(result.role));
    } catch (error) {
      throw new Error(AuthLoginErrorMessageUtilities.getSafeMessage(error, t));
    }
  }, [mutateDemoRole, navigateToDashboard, t]);

  const handleResetPassword = useCallback(async (): Promise<void> => {
    throw new Error(t('FORGOT_PASSWORD_HELP'));
  }, [t]);

  return (
    <AuthLoginErrorBoundary>
      <GymSmartLogin
        homeHref={AuthUrlConfig.PAGES.LANDING}
        ribbonSrc="/images/gymsmart-ribbon.png"
        initialRole={initialRole}
        demoCredentials={isDemoEnabled ? DEMO_CREDENTIALS : null}
        onSignIn={handleSignIn}
        onDemo={handleDemo}
        onResetPassword={handleResetPassword}
      />
    </AuthLoginErrorBoundary>
  );
}
