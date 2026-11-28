// RESPONSIBILITY: Orchestrates the public Login visual composition via the exact GymSmartLogin UI component wired to ERP auth mutations.
'use client';

import { useCallback } from 'react';

import { useTranslations } from 'next-intl';

import { useRouter } from 'next/navigation';

import GymSmartLogin from '@/components/gymsmart/GymSmartLogin';

import type { DemoRole, LoginInput } from '@/components/gymsmart/auth';

import AuthLoginErrorBoundary from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary';

import { AuthUrlConfig } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/config/auth_login_credentials_and_demo_access.url_config';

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

/**
 * Composes the Login view using the canonical GymSmartLogin presentation component connected to ERP Auth API mutations.
 * @description Uses the exact split obsidian design & asset structure while preserving same-origin session cookies and role redirects.
 * @dependencies GymSmartLogin, useAuthLoginMutation, AuthUrlConfig, AuthRoleRedirectUtilities.
 */
export default function AuthLoginMain() {
  const router = useRouter();
  const t = useTranslations('AUTH_LOGIN');
  const { mutateCredentials, mutateDemoRole } = useAuthLoginMutation();

  const handleSignIn = useCallback(async ({ email, password }: LoginInput): Promise<void> => {
    try {
      const result = await mutateCredentials({ email, password }, crypto.randomUUID());
      const redirectTarget = AuthRoleRedirectUtilities.getDashboardRoute(result.role);
      if (redirectTarget) {
        router.replace(redirectTarget);
      }
    } catch (error) {
      throw new Error(AuthLoginErrorMessageUtilities.getSafeMessage(error, t));
    }
  }, [mutateCredentials, router, t]);

  const handleDemo = useCallback(async (role: DemoRole): Promise<void> => {
    try {
      const result = await mutateDemoRole(DEMO_ROLE_MAP[role], crypto.randomUUID());
      const redirectTarget = AuthRoleRedirectUtilities.getDashboardRoute(result.role);
      if (redirectTarget) {
        router.replace(redirectTarget);
      }
    } catch (error) {
      throw new Error(AuthLoginErrorMessageUtilities.getSafeMessage(error, t));
    }
  }, [mutateDemoRole, router, t]);

  const handleResetPassword = useCallback(async (): Promise<void> => {
    throw new Error(t('FORGOT_PASSWORD_HELP'));
  }, [t]);

  return (
    <AuthLoginErrorBoundary>
      <GymSmartLogin
        homeHref={AuthUrlConfig.PAGES.LANDING}
        ribbonSrc="/images/gymsmart-ribbon.png"
        onSignIn={handleSignIn}
        onDemo={handleDemo}
        onResetPassword={handleResetPassword}
      />
    </AuthLoginErrorBoundary>
  );
}
