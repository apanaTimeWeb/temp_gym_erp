'use client';

import { getUser } from '@/lib/api';

import type { UserProfile } from '@/lib/api';

/** Preserve the existing consumer-facing profile type without inventing claims. */
export interface UserSessionData extends UserProfile {}

/**
 * Frontend permission checks are UX controls only, never server authorization.
 * The discovered session-status schema does not expose capability grants and
 * its GET route is not registered in the current host. No role-to-permission
 * mapping or browser-stored profile can substitute for that missing contract.
 */
function denyUnverifiedPermission(_permission: string): boolean {
  return false;
}

export function usePermissions(): {
  can: (permission: string) => boolean;
  user: UserSessionData | null;
} {
  return { can: denyUnverifiedPermission, user: getUser() };
}

export default usePermissions;
