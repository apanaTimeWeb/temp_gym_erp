// RESPONSIBILITY: Standalone harness seed helper for session-status-refresh-and-restore offline tests (Rule 0G-B & Gate 8).
// FLOW: auth-session.harness.ts -> buildStoredRefreshTokenSeed() -> deterministic refresh row fixture.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type { StoredRefreshTokenRow } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';

/** Deterministic stored refresh token row used strictly in isolated Jest unit tests (Rule 0G-B). */
export function buildStoredRefreshTokenSeed(
  overrides?: Partial<StoredRefreshTokenRow>,
): StoredRefreshTokenRow {
  return {
    id: '550e8400-e29b-41d4-a716-446655440210',
    sessionId: '550e8400-e29b-41d4-a716-446655440211',
    tokenFamilyId: '550e8400-e29b-41d4-a716-446655440212',
    expiresAt: new Date(Date.now() + 3_600_000),
    rotatedAt: null,
    reusedAt: null,
    userId: '550e8400-e29b-41d4-a716-446655440110',
    role: UserRole.ADMIN,
    gymId: '550e8400-e29b-41d4-a716-446655440120',
    branchId: '550e8400-e29b-41d4-a716-446655440130',
    permVersion: 1,
    sessionRevokedAt: null,
    ...overrides,
  };
}
