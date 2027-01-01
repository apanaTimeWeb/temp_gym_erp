// RESPONSIBILITY: Deterministic standalone seed helper for trainer account-security offline harness (Rules 0G-B, 101).
// FLOW: account-security.harness.ts -> seedAccountSecurityFixture() -> in-memory MASTER_DB state.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type { DataSource } from 'typeorm';

export const HARNESS_TRAINER_USER_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_CURRENT_SESSION_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_OTHER_SESSION_ID = '55555555-5555-4555-8555-555555555555';

/**
 * Idempotently seeds MASTER_DB auth rows required for trainer account-security standalone tests.
 * Uses transactional existence checks / upsert semantics (zero duplicate DDL).
 */
export async function seedTrainerAccountSecurity(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "mfa_enabled", "is_active")
     VALUES ($1::uuid, $2, $3, $4, false, true)
     ON CONFLICT ("id") DO NOTHING`,
    [
      HARNESS_TRAINER_USER_ID,
      'trainer@example.com',
      'scrypt$placeholder$placeholder',
      'Michael Trainer',
    ],
  );
  await dataSource.query(
    `INSERT INTO "auth_user_tenant_memberships" ("user_id", "gym_id", "branch_id", "role", "is_active")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4, true)
     ON CONFLICT DO NOTHING`,
    [HARNESS_TRAINER_USER_ID, HARNESS_GYM_ID, HARNESS_BRANCH_ID, UserRole.TRAINER],
  );
}
