// RESPONSIBILITY: Pure framework-free validation & normalization for 7-day recurring availability honoring PG CHECK constraints (Rules 56, 71).
// FLOW: Orchestrator / Mapper -> pure domain helpers (zero NestJS/TypeORM/HTTP imports).

import {
  DAY_NAME_TO_DOW,
  TRAINER_AVAILABILITY_DAYS,
  TRAINER_AVAILABILITY_DEFAULTS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
import {
  TrainerAvailabilityInvalidDaysException,
  TrainerAvailabilityInvalidTimeRangeException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';

import type {
  NormalizedAvailabilityWriteSlot,
  TrainerDayOfWeek,
  WeeklyAvailabilitySlotWireData,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

/** Validates exactly 7 unique days (Monday..Sunday) and produces PG-safe write slots. */
export function validateAndNormalizeWeeklySlots(
  input: Array<{ day: TrainerDayOfWeek; isAvailable: boolean; startTime: string; endTime: string }>,
): NormalizedAvailabilityWriteSlot[] {
  if (input.length !== TRAINER_AVAILABILITY_DAYS.length) {
    throw new TrainerAvailabilityInvalidDaysException();
  }
  const seen = new Set<string>();
  const slots: NormalizedAvailabilityWriteSlot[] = [];
  for (const item of input) {
    if (!TRAINER_AVAILABILITY_DAYS.includes(item.day) || seen.has(item.day)) {
      throw new TrainerAvailabilityInvalidDaysException();
    }
    if (!TIME_PATTERN.test(item.startTime) || !TIME_PATTERN.test(item.endTime)) {
      throw new TrainerAvailabilityInvalidTimeRangeException();
    }
    if (item.isAvailable && item.endTime <= item.startTime) {
      throw new TrainerAvailabilityInvalidTimeRangeException();
    }
    seen.add(item.day);
    // Ensure PG CHK_tr_avail_time_range (end_time > start_time) holds even for off-days like 00:00..00:00.
    const safeStart = !item.isAvailable && item.endTime <= item.startTime ? TRAINER_AVAILABILITY_DEFAULTS.OFF_START_TIME : item.startTime;
    const safeEnd = !item.isAvailable && item.endTime <= item.startTime ? TRAINER_AVAILABILITY_DEFAULTS.OFF_END_TIME : item.endTime;
    slots.push({
      dayOfWeek: DAY_NAME_TO_DOW[item.day],
      startTime: safeStart,
      endTime: safeEnd,
      isAvailable: item.isAvailable,
    });
  }
  return slots;
}

/** Builds complete Monday..Sunday wire array filling sensible defaults for missing DB rows. */
export function buildDefaultWeekSlots(): WeeklyAvailabilitySlotWireData[] {
  return TRAINER_AVAILABILITY_DAYS.map((day) => ({
    day,
    isAvailable: false,
    startTime: TRAINER_AVAILABILITY_DEFAULTS.START_TIME,
    endTime: TRAINER_AVAILABILITY_DEFAULTS.END_TIME,
  }));
}
