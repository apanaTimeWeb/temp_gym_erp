// RESPONSIBILITY: Deterministic offline seed fixture for coaching-sessions harness (Rules 0G-B, 55, 14-Gate Freeze #8).
// FLOW: Unit tests / local harness -> sample coaching_sessions rows (zero prod writes).

import type { RawTrainerSessionRow } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';

export const HARNESS_SESSION_GYM_ID = '00000000-0000-4000-8000-000000000010';
export const HARNESS_SESSION_BRANCH_ID = '00000000-0000-4000-8000-000000000020';
export const HARNESS_SESSION_ACTOR_ID = '00000000-0000-4000-8000-000000000030';
export const HARNESS_SESSION_STAFF_ID = '00000000-0000-4000-8000-000000000040';
export const HARNESS_SESSION_MEMBER_ID = '00000000-0000-4000-8000-000000000050';
export const HARNESS_SESSION_ID = '00000000-0000-4000-8000-000000000911';

export function buildSeedSessionRows(): RawTrainerSessionRow[] {
  return [
    {
      id: HARNESS_SESSION_ID,
      branch_id: HARNESS_SESSION_BRANCH_ID,
      member_id: HARNESS_SESSION_MEMBER_ID,
      member_name: 'Rahul Sharma',
      member_phone: '9876543210',
      trainer_staff_id: HARNESS_SESSION_STAFF_ID,
      scheduled_at: new Date('2026-12-28T09:00:00.000Z'),
      duration_minutes: 60,
      status: 'SCHEDULED',
      notes: 'Location: Studio A',
    },
  ];
}
