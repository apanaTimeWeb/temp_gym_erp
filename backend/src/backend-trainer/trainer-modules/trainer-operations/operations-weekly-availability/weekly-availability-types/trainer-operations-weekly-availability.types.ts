// RESPONSIBILITY: Strict TypeScript types for weekly availability rows, leave summary rows, wire DTOs, and envelopes (Rules 3, 59, 62).
// FLOW: Repository rows -> Domain -> Mapper -> Wire DTOs / ApiSuccess envelopes.

import type { TRAINER_AVAILABILITY_DAYS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';

export type TrainerDayOfWeek = (typeof TRAINER_AVAILABILITY_DAYS)[number];
export type TrainerLeaveSummaryStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** Raw SQL row selected from TENANT_DB.trainer_availability. */
export interface RawTrainerAvailabilityRow {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

/** Raw SQL read-only row selected from TENANT_DB.trainer_leave_requests. */
export interface RawTrainerLeaveSummaryRow {
  id: string;
  staff_id: string;
  start_date: Date | string;
  end_date: Date | string;
  reason: string | null;
  status: string;
  created_at: Date | string;
}

/** Raw SQL row for trainer staff lookup. */
export interface RawTrainerAvailabilityStaffRow {
  id: string;
  primary_branch_id: string | null;
}

/** Wire availability slot matching FE TrainerScheduleWeeklyAvailabilitySchema 1:1. */
export interface WeeklyAvailabilitySlotWireData {
  day: TrainerDayOfWeek;
  isAvailable: boolean;
  startTime: string;
  endTime: string;
}

/** Wire leave summary item matching FE TrainerScheduleLeaveRequestSchema 1:1. */
export interface TrainerLeaveSummaryWireData {
  id: string;
  trainerId: string;
  startDate: string;
  endDate: string;
  reason: string;
  leaveType: 'Other';
  status: TrainerLeaveSummaryStatus;
  createdAt: string;
}

/** Composite schedule response matching FE TrainerScheduleScheduleResponseSchema 1:1. */
export interface TrainerScheduleWireData {
  availability: WeeklyAvailabilitySlotWireData[];
  leaves: TrainerLeaveSummaryWireData[];
}

/** Normalized DB write slot enforcing CHK_tr_avail_time_range. */
export interface NormalizedAvailabilityWriteSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

/** Simple envelope payload consumed by ResponseInterceptor. */
export interface AvailabilitySimpleResult<T> {
  message: string;
  data: T;
}

/** Canonical command envelope. */
export type AvailabilityCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Command outcome carrying HTTP status and replay flag. */
export interface AvailabilityCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: AvailabilityCommandEnvelope<T>;
}
