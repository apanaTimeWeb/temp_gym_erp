// RESPONSIBILITY: Pure framework-free domain rules for weekday/status conversion, time windows & duration hours (Rules 34, 95).
// FLOW: Services/Mappers -> pure helpers (zero NestJS/TypeORM imports).

import {
  ShiftInvalidTimeRangeException,
  ShiftSelfSubstituteException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-exceptions/manager-trainer-schedule.exceptions';
import { TrainerShiftStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';

import type {
  ShiftDayWire,
  ShiftStatusWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';

const DAY_WIRE_TO_DOW: Record<ShiftDayWire, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const DOW_TO_DAY_WIRE: Record<number, ShiftDayWire> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

export function dayWireToDow(day: ShiftDayWire): number {
  return DAY_WIRE_TO_DOW[day];
}

export function dowToDayWire(dow: number): ShiftDayWire {
  return DOW_TO_DAY_WIRE[dow] ?? 'Monday';
}

export function statusWireToDb(status: ShiftStatusWire): TrainerShiftStatus {
  if (status === 'Off') return TrainerShiftStatus.OFF;
  if (status === 'Leave') return TrainerShiftStatus.LEAVE;
  return TrainerShiftStatus.ACTIVE;
}

export function statusDbToWire(status: TrainerShiftStatus): ShiftStatusWire {
  if (status === TrainerShiftStatus.OFF) return 'Off';
  if (status === TrainerShiftStatus.LEAVE) return 'Leave';
  return 'Active';
}

export function assertValidShiftWindow(startTime: string, endTime: string): void {
  if (startTime >= endTime) {
    throw new ShiftInvalidTimeRangeException();
  }
}

export function assertValidSubstitute(trainerId: string, substituteId: string | null | undefined): void {
  if (substituteId && substituteId === trainerId) {
    throw new ShiftSelfSubstituteException();
  }
}

export function computeShiftHours(startTime: string, endTime: string): number {
  const [sh = 0, sm = 0] = startTime.split(':').map(Number);
  const [eh = 0, em = 0] = endTime.split(':').map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  return mins > 0 ? Math.round((mins / 60) * 100) / 100 : 0;
}

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`) so searches match literally. */
export function escapeShiftLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}
