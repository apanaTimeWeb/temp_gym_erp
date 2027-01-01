// Historical same-origin Auth infrastructure route, documented in the session owner contract.
import { GET as getSessionStatus } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/api/route_handlers/AuthSessionStatusRefreshAndRestoreTokenRouteHandler';

import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  return getSessionStatus(request);
}
