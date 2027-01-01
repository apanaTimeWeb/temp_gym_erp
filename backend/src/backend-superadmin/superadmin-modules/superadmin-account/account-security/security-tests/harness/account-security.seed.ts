// RESPONSIBILITY: Deterministic offline seed helper for account-security unit & contract tests (Rule 0G-B & Gate 8).
// FLOW: Jest specs -> buildSecurityProfileSeed() / buildSecurityCredentialSeed() -> offline fixtures.

import type {
  RawSuperadminSecurityProfileRow,
  SuperadminSecurityCredentialRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';

/** Deterministic credential lookup fixture for isolated Jest tests. */
export function buildSecurityCredentialSeed(
  passwordHash: string,
  overrides?: Partial<SuperadminSecurityCredentialRow>,
): SuperadminSecurityCredentialRow {
  return {
    id: '550e8400-e29b-41d4-a716-446655440950',
    password_hash: passwordHash,
    mfa_enabled: false,
    ...overrides,
  };
}

/** Deterministic profile projection fixture for 2FA response tests. */
export function buildSecurityProfileSeed(
  overrides?: Partial<RawSuperadminSecurityProfileRow>,
): RawSuperadminSecurityProfileRow {
  return {
    id: '550e8400-e29b-41d4-a716-446655440950',
    full_name: 'Aarav Rao',
    email: 'superadmin@demo.gym',
    phone: '+919876543210',
    mfa_enabled: false,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    timezone: 'Asia/Kolkata',
    language: 'en',
    avatar_url: null,
    last_login_at: new Date('2026-12-23T09:00:00.000Z'),
    ...overrides,
  };
}
