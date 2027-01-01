// RESPONSIBILITY: Deterministic offline seed fixture for coaching-individual-progress harness (Rules 0G-B, 55, 14-Gate Freeze #8).
// FLOW: Unit tests / local harness -> sample member_progress_logs rows (zero prod writes).

import type { RawProgressLogRow } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

export const HARNESS_PROG_GYM_ID = '00000000-0000-4000-8000-000000000010';
export const HARNESS_PROG_BRANCH_ID = '00000000-0000-4000-8000-000000000020';
export const HARNESS_PROG_ACTOR_ID = '00000000-0000-4000-8000-000000000030';
export const HARNESS_PROG_STAFF_ID = '00000000-0000-4000-8000-000000000040';
export const HARNESS_PROG_MEMBER_ID = '00000000-0000-4000-8000-000000000050';
export const HARNESS_PROG_ENTRY_ID = '00000000-0000-4000-8000-000000001011';

export function buildSeedProgressRows(): RawProgressLogRow[] {
  return [
    {
      id: HARNESS_PROG_ENTRY_ID,
      member_id: HARNESS_PROG_MEMBER_ID,
      trainer_staff_id: HARNESS_PROG_STAFF_ID,
      recorded_date: '2026-12-28',
      weight_grams: 75500,
      body_fat_bps: 1820,
      measurements_json: { heightCm: 175, muscleMassKg: 34.1, recordedBy: 'Coach Arjun' },
      medical_notes_encrypted: 'enc:mild-knee-strain',
    },
  ];
}
