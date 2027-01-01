// RESPONSIBILITY: Deterministic offline seed fixture for coaching-progress-comparison harness (Rules 0G-B, 55, 14-Gate Freeze #8).
// FLOW: Unit specs -> sample non-sensitive measurement rows (zero prod writes).

import type { RawComparisonLogRow } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';

export const HARNESS_COMP_GYM_ID = '00000000-0000-4000-8000-000000000010';
export const HARNESS_COMP_BRANCH_ID = '00000000-0000-4000-8000-000000000020';
export const HARNESS_COMP_ACTOR_ID = '00000000-0000-4000-8000-000000000030';
export const HARNESS_COMP_STAFF_ID = '00000000-0000-4000-8000-000000000040';
export const HARNESS_COMP_MEMBER_A = '00000000-0000-4000-8000-000000000051';
export const HARNESS_COMP_MEMBER_B = '00000000-0000-4000-8000-000000000052';

export function buildSeedComparisonLogs(): RawComparisonLogRow[] {
  return [
    { member_id: HARNESS_COMP_MEMBER_A, recorded_date: '2026-10-01', weight_grams: 78000, body_fat_bps: 1950, measurements_json: { heightCm: 175, muscleMassKg: 34 } },
    { member_id: HARNESS_COMP_MEMBER_A, recorded_date: '2026-12-01', weight_grams: 74500, body_fat_bps: 1750, measurements_json: { heightCm: 175, muscleMassKg: 35 } },
    { member_id: HARNESS_COMP_MEMBER_B, recorded_date: '2026-12-01', weight_grams: 65000, body_fat_bps: 2200, measurements_json: { heightCm: 165, muscleMassKg: 26 } },
  ];
}
