import { AuthRoleConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessRoleConstants';

import { AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/config/auth_login_credentials_and_demo_access.url_config';

import type { AuthRole } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessContracts';



export const AuthRoleRedirectUtilities = {
  /** Maps an Auth role to its documented dashboard route. */
  getDashboardRoute(role: AuthRole): string | null {
    switch (role) {
      case AuthRoleConstants.SUPERADMIN:
        return AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES.SUPERADMIN_DASHBOARD;
      case AuthRoleConstants.ADMIN:
        return AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES.ADMIN_DASHBOARD;
      case AuthRoleConstants.MANAGER:
        return AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES.MANAGER_DASHBOARD;
      case AuthRoleConstants.TRAINER:
        return AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES.TRAINER_DASHBOARD;
      case AuthRoleConstants.MEMBER:
        return AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES.MEMBER_DASHBOARD;
      default:
        return null;
    }
  },
} as const;
