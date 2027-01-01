// RESPONSIBILITY: Deterministic offline seed fixture for operations-weekly-availability harness (Rules 0G-B, 55, 14-Gate Freeze #8).
// FLOW: Unit specs -> sample availability rows (zero prod writes).

import type { RawTrainerAvailabilityRow } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

export const HARNESS_AVAIL_GYM_ID = '00000000-0000-4000-8000-000000000010';
export const HARNESS_AVAIL_BRANCH_ID = '00000000-0000-4000-8000-000000000020';
export const HARNESS_AVAIL_ACTOR_ID = '00000000-0000-4000-8000-000000000030';
export const HARNESS_AVAIL_STAFF_ID = '00000000-0000-4000-8000-000000000040';

export function buildSeedAvailabilityRows(): RawTrainerAvailabilityRow[] {
  return [
    { day_of_week: 1, start_time: '06:00', end_time: '18:00', is_available: true },
    { day_of_week: 2, start_time: '07:00', end_time: '19:00', is_available: true },
  ];
}
