// RESPONSIBILITY: Read-only verification seed helper (profile-and-security owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> checks active MANAGER membership in MASTER_DB without writing rows.

import { UserRole } from '@/core/constants/auth.roles.constants';

import { PROFILE_SECURITY_SEED_IDS } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-tests/fixtures/manager-profile-and-security-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Verifies seeded manager identity exists in MASTER_DB without mutating tables. */
export async function countSeededManagerProfiles(masterManager: EntityManager): Promise<number> {
  const rows: unknown = await masterManager.query(
    `SELECT COUNT(*)::int AS "total" FROM "users" u
     INNER JOIN "auth_user_tenant_memberships" m
       ON m."user_id" = u."id" AND m."gym_id" = $2::uuid AND m."role" = $3
      AND m."is_active" = true AND m."deleted_at" IS NULL
     WHERE u."id" = $1::uuid AND u."is_active" = true AND u."deleted_at" IS NULL`,
    [PROFILE_SECURITY_SEED_IDS.USER_ID, PROFILE_SECURITY_SEED_IDS.GYM_ID, UserRole.MANAGER],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
