// RESPONSIBILITY: Provides deterministic idempotent seed fixtures for the standalone personal-profile test harness (Rule 0G-B & Rule 19 §20).
// FLOW: harness.ts -> seedTrainerPersonalProfileHarnessData() -> isolated in-memory fixture rows.

import { UserRole } from '@/core/constants/auth.roles.constants';

import type {
  TrainerMasterIdentityRow,
  TrainerProfileJoinedRow,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';

export const HARNESS_IDS = {
  GYM_A: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  GYM_B: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  BRANCH_A: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  USER_A: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  STAFF_A: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  REQUEST_ID: '550e8400-e29b-41d4-a716-446655440000',
} as const;

/** Builds deterministic MASTER_DB identity and TENANT_DB joined profile rows for offline tests. */
export function seedTrainerPersonalProfileHarnessData(): {
  masterIdentity: TrainerMasterIdentityRow;
  profileRow: TrainerProfileJoinedRow;
} {
  return {
    masterIdentity: {
      id: HARNESS_IDS.USER_A,
      email: 'trainer@example.com',
      full_name: 'Michael Trainer',
      phone: '+919876543210',
    },
    profileRow: {
      staff_id: HARNESS_IDS.STAFF_A,
      user_id: HARNESS_IDS.USER_A,
      gym_id: HARNESS_IDS.GYM_A,
      branch_id: HARNESS_IDS.BRANCH_A,
      primary_branch_id: HARNESS_IDS.BRANCH_A,
      full_name: 'Michael Trainer',
      email: 'trainer@example.com',
      phone: '+919876543210',
      role_code: UserRole.TRAINER,
      joined_date: '2024-01-15',
      created_at: new Date('2024-01-15T00:00:00.000Z'),
      certifications: ['ACE Certified Personal Trainer'],
      bank_name: 'HDFC Bank',
      bank_account_encrypted: 'enc:50100234567890',
      ifsc_code: 'HDFC0001234',
      upi_id_encrypted: 'enc:michael@oksbi',
      emergency_contact_name: 'Ananya Trainer',
      emergency_contact_phone: '+919876500001',
      tp_id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      specialization: ['Strength & Conditioning'],
      bio: 'Strength coach.',
      experience_years: 6,
      profile_photo_url: 'https://cdn.example.com/trainer.webp',
      languages_spoken: ['English', 'Hindi'],
      account_holder_name: 'Michael Trainer',
      emergency_contact_relation: 'Spouse',
    },
  };
}
