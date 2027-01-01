// RESPONSIBILITY: Deterministic offline seed helper for account-profile-overview tests (Rule 0G-B & Gate 8).
// FLOW: Jest specs -> buildAccountProfileRowSeed() -> RawSuperadminProfileRow fixture.

import type { RawSuperadminProfileRow } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';

/** Deterministic non-production row matching MASTER_DB join projection. */
export function buildAccountProfileRowSeed(
  overrides?: Partial<RawSuperadminProfileRow>,
): RawSuperadminProfileRow {
  return {
    id: '550e8400-e29b-41d4-a716-446655440910',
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
