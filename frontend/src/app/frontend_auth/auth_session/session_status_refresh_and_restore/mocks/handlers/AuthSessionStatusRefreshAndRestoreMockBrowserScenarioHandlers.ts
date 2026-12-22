import { StatusCodes } from 'http-status-codes';

import { http, HttpResponse } from 'msw';

import { AuthErrorConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreErrorConstants';

import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';

// RESPONSIBILITY: Owns deterministic browser-facing Auth MSW error/scenario handlers used to exercise session recovery flows.

export const AuthMockBrowserScenarioHandlers = {
  unavailableRefresh: http.post(`*${AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.PROXY_REFRESH}`, () => HttpResponse.json(
    {
      success: false,
      message: AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
      data: null,
      error: AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
      errorCode: AuthErrorConstants.CODE.UPSTREAM_UNAVAILABLE,
      statusCode: StatusCodes.BAD_GATEWAY,
    },
    { status: StatusCodes.BAD_GATEWAY },
  )),
} as const;
