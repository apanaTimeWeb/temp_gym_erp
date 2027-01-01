// RESPONSIBILITY: Pure TypeScript domain, SQL row & wire contracts for trainer-schedule (Rules 0H, 82A, 95).
// FLOW: Repository/Mapper/Service/Controller share local typed interfaces without circular imports.

import type {
  ShiftDayWire,
  ShiftStatusWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';
import type { TrainerShiftStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';

/** Raw SQL row for branch trainer directory joined with shifts. */
export interface ScheduleTrainerRow {
  trainer_id: string;
  trainer_name: string;
  trainer_role: string;
  staff_status: string;
}

/** Raw SQL row for trainer shifts joined with trainer display info. */
export interface TrainerShiftJoinedRow {
  id: string;
  staff_id: string;
  trainer_name: string;
  trainer_role: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  status: TrainerShiftStatus;
  notes: string | null;
  location: string | null;
  substitute_staff_id: string | null;
}

/** Wire shift representation matching FE `managerScheduleShiftSchema` 1:1. */
export interface TrainerShiftWire {
  readonly id: string;
  readonly trainerId: string;
  readonly trainerName: string;
  readonly trainerRole: string;
  readonly day: ShiftDayWire;
  readonly startTime: string;
  readonly endTime: string;
  readonly status: ShiftStatusWire;
  readonly notes?: string;
  readonly location?: string;
  readonly substituteTrainerId?: string;
}

/** Wire trainer schedule summary matching FE `managerScheduleTrainerSchema` 1:1. */
export interface TrainerScheduleSummaryWire {
  readonly trainerId: string;
  readonly trainerName: string;
  readonly trainerRole: string;
  readonly isActive: boolean;
  readonly shifts: TrainerShiftWire[];
  readonly totalShiftsPerWeek: number;
  readonly totalHoursPerWeek: number;
}

/** Wire schedule KPIs matching FE `managerScheduleKpiSchema` 1:1. */
export interface ScheduleKpisWire {
  readonly totalTrainers: number;
  readonly trainersOnDutyToday: number;
  readonly trainersOnLeaveToday: number;
  readonly totalShiftsThisWeek: number;
  readonly totalClassesThisWeek: number;
  readonly avgOccupancyRate: number;
  readonly totalEnrolledMembers: number;
}

/** Aggregate payload for GET /api/v1/manager/schedule. */
export interface ScheduleOverviewWire {
  readonly trainers: TrainerScheduleSummaryWire[];
  readonly kpis: ScheduleKpisWire;
}

/** Delete confirmation payload matching FE contract. */
export interface ShiftDeleteResultWire {
  readonly id: string;
}

/** Input contract for atomic outbox + audit_logs persistence. */
export interface ShiftAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
