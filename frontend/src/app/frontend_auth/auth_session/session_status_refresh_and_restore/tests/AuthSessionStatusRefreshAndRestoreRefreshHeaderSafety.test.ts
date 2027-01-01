// RESPONSIBILITY: Guard the historical refresh route against silently replacing malformed caller retry keys.
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/api/route_handlers/AuthSessionStatusRefreshAndRestoreRefreshRouteHandler';
import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';
import { AuthSessionConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreSessionConstants';
import { AuthErrorConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreErrorConstants';

describe('Refresh route UUIDv4 caller intent safety', () => {
  it.each(['not-a-uuid', ' ', '00000000-0000-0000-0000-000000000000'])(
    'rejects present malformed Idempotency-Key %j without rotating cookies',
    async (idempotencyKey) => {
      const request = new NextRequest(new URL(AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.PROXY_REFRESH, 'http://localhost:3000'), {
        method: 'POST',
        headers: {
          cookie: `${AuthSessionConstants.COOKIES.REFRESH_TOKEN}=supplied-old-token`,
          [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: idempotencyKey,
        },
      });
      const response = await POST(request);
      const body = await response.json();
      expect(response.status).toBe(StatusCodes.BAD_REQUEST);
      expect(body.errorCode).toBe(AuthErrorConstants.CODE.IDEMPOTENCY_REQUIRED);
      expect(response.headers.get('set-cookie')).toBeNull();
    },
  );
});
