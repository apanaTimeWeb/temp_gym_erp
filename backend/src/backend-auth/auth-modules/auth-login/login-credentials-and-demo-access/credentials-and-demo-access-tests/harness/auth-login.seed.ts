// RESPONSIBILITY: Standalone harness seed helper for auth-login offline unit tests (Rule 0G-B & Gate 8).
// FLOW: auth-login.harness.ts -> buildAuthLoginHarnessUser() -> deterministic active user fixture.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type { AuthUserCredentialRecord } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';

/** Deterministic non-production user record used strictly by isolated Jest unit tests (Rule 0G-B). */
export function buildAuthLoginHarnessUser(
  passwordHash: string,
  overrides?: Partial<AuthUserCredentialRecord>,
): AuthUserCredentialRecord {
  return {
    id: '550e8400-e29b-41d4-a716-446655440110',
    email: 'owner@demo.gym',
    passwordHash,
    fullName: 'Vikram Rao',
    mfaEnabled: false,
    isActive: true,
    memberships: [
      {
        membershipId: '550e8400-e29b-41d4-a716-446655440140',
        userId: '550e8400-e29b-41d4-a716-446655440110',
        gymId: '550e8400-e29b-41d4-a716-446655440120',
        branchId: '550e8400-e29b-41d4-a716-446655440130',
        role: UserRole.ADMIN,
        permVersion: 1,
        isPrimary: true,
      },
    ],
    ...overrides,
  };
}
