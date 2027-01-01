// RESPONSIBILITY: Standalone harness seed helper for logout-session-termination offline tests (Rule 0G-B & Gate 8).
// FLOW: auth-logout.harness.ts -> buildLogoutTargetSeed() -> deterministic logout target.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type { VerifiedLogoutTarget } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-types/auth-logout-session-termination.types';

/** Deterministic verified target used strictly in isolated Jest unit tests (Rule 0G-B). */
export function buildLogoutTargetSeed(
  overrides?: Partial<VerifiedLogoutTarget>,
): VerifiedLogoutTarget {
  return {
    userId: '550e8400-e29b-41d4-a716-446655440110',
    sessionId: '550e8400-e29b-41d4-a716-446655440211',
    role: UserRole.ADMIN,
    gymId: '550e8400-e29b-41d4-a716-446655440120',
    ...overrides,
  };
}
