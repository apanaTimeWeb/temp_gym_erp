// RESPONSIBILITY: Maps TENANT_DB.trainer_availability and read-only leave rows to FE-parity wire DTOs (Rules 56, 82A, 95).
// FLOW: Repository rows -> Mapper -> Controller response.

import {
  DOW_TO_DAY_NAME,
  TRAINER_AVAILABILITY_DAYS,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
import { buildDefaultWeekSlots } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-domain/trainer-operations-weekly-availability.domain';

import type {
  RawTrainerAvailabilityRow,
  RawTrainerLeaveSummaryRow,
  TrainerLeaveSummaryStatus,
  TrainerLeaveSummaryWireData,
  WeeklyAvailabilitySlotWireData,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

function toDateOnly(value: Date | string): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}

function toIsoTimestamp(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function normalizeLeaveStatus(raw: string): TrainerLeaveSummaryStatus {
  const upper = raw.toUpperCase();
  if (upper === 'APPROVED' || upper === 'REJECTED') return upper;
  return 'PENDING';
}

/** Merges persisted DB weekday rows into an ordered Monday..Sunday 7-day array. */
export function mapAvailabilityRowsToWire(rows: RawTrainerAvailabilityRow[]): WeeklyAvailabilitySlotWireData[] {
  const defaults = new Map(buildDefaultWeekSlots().map((slot) => [slot.day, slot]));
  for (const row of rows) {
    const day = DOW_TO_DAY_NAME[row.day_of_week];
    if (!day) continue;
    defaults.set(day, {
      day,
      isAvailable: Boolean(row.is_available),
      startTime: row.start_time,
      endTime: row.end_time,
    });
  }
  return TRAINER_AVAILABILITY_DAYS.map((day) => defaults.get(day)!);
}

/** Maps read-only leave rows to FE TrainerScheduleLeaveRequestSchema 1:1. */
export function mapLeaveSummaryRowToWire(row: RawTrainerLeaveSummaryRow): TrainerLeaveSummaryWireData {
  return {
    id: row.id,
    trainerId: row.staff_id,
    startDate: toDateOnly(row.start_date),
    endDate: toDateOnly(row.end_date),
    reason: row.reason ?? '',
    leaveType: 'Other',
    status: normalizeLeaveStatus(row.status),
    createdAt: toIsoTimestamp(row.created_at),
  };
}
