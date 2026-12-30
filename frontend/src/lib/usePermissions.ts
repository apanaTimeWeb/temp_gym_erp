'use client';

import { useCallback, useEffect, useState } from 'react';

import { getVerifiedSessionUser } from '@/lib/session_identity';
import { subscribeSessionInvalidated } from '@/lib/session_events';

import type { UserProfile } from '@/lib/session_identity';

export type UserSessionData = UserProfile;

const PERMISSION_KEY_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

/**
 * Session identity and capability keys are read from the same-origin server handler.
 * Permissions remain strictly fail-closed: only exact non-wildcard keys returned by
 * GET /api/v1/auth/me (backed by MASTER_DB RBAC tables) evaluate to true.
 * Never infer capabilities from roles, cookies, or browser storage.
 */
function hasVerifiedPermission(user: UserSessionData | null, permission: string): boolean {
  if (!user || !PERMISSION_KEY_PATTERN.test(permission) || !Array.isArray(user.permissions)) {
    return false;
  }
  return user.permissions.includes(permission);
}

export function usePermissions(): {
  can: (permission: string) => boolean;
  user: UserSessionData | null;
} {
  const [user, setUser] = useState<UserSessionData | null>(null);

  useEffect(() => {
    let active: AbortController | undefined;
    let disposed = false;

    function refreshIdentity() {
      active?.abort();
      setUser(null);
      const request = new AbortController();
      active = request;
      void getVerifiedSessionUser(request.signal).then(identity => {
        if (!disposed && !request.signal.aborted) setUser(identity);
      });
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') refreshIdentity();
      else {
        active?.abort();
        setUser(null);
      }
    }

    const unsubscribe = subscribeSessionInvalidated(() => {
      active?.abort();
      setUser(null);
    });
    refreshIdentity();
    window.addEventListener('focus', refreshIdentity);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      disposed = true;
      unsubscribe();
      active?.abort();
      window.removeEventListener('focus', refreshIdentity);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const can = useCallback((permission: string) => hasVerifiedPermission(user, permission), [user]);

  return { can, user };
}

export default usePermissions;
