'use client';

import { useEffect, useState } from 'react';

import { getVerifiedSessionUser } from '@/lib/session_identity';
import { subscribeSessionInvalidated } from '@/lib/session_events';

import type { UserProfile } from '@/lib/session_identity';

export type UserSessionData = UserProfile;

/**
 * Session identity is read from the existing same-origin server handler.
 * Permissions remain fail-closed: the source-verified AuthUser schema does
 * not expose grants. Never infer capabilities from roles or profile fields.
 */
function denyUnverifiedPermission(_permission: string): boolean {
  return false;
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

  return { can: denyUnverifiedPermission, user };
}

export default usePermissions;
