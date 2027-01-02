import { AuthRoleConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreRoleConstants';

import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';

import type { AuthRole } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/types/AuthSessionStatusRefreshAndRestoreContracts';



export const AuthRoleRedirectUtilities = {
  /** Maps an Auth role to its documented dashboard route. */
  getDashboardRoute(role: AuthRole): string | null {
    switch (role) {
      case AuthRoleConstants.SUPERADMIN:
        return AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES.SUPERADMIN_DASHBOARD;
      case AuthRoleConstants.ADMIN:
        return AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES.ADMIN_DASHBOARD;
      case AuthRoleConstants.MANAGER:
        return AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES.MANAGER_DASHBOARD;
      case AuthRoleConstants.TRAINER:
        return AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES.TRAINER_DASHBOARD;
      case AuthRoleConstants.MEMBER:
        return AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES.MEMBER_DASHBOARD;
      default:
        return null;
    }
  },
} as const;
