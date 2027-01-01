// RESPONSIBILITY: Deterministic seed builders for trainer-schedule isolated test harness (Rule 0G-B, Gate 8).
import {
  TrainerShiftEntity,
  TrainerShiftStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';

import type {
  ScheduleTrainerRow,
  TrainerShiftJoinedRow,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-000000000001';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-000000000002';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-000000000003';
export const HARNESS_TRAINER_ID = '44444444-4444-4444-8444-000000000004';
export const HARNESS_SHIFT_ID = '55555555-5555-4555-8555-000000000005';
export const HARNESS_REQUEST_ID = '66666666-6666-4666-8666-000000000006';

export function buildSeededTrainerRow(overrides: Partial<ScheduleTrainerRow> = {}): ScheduleTrainerRow {
  return { trainer_id: HARNESS_TRAINER_ID, trainer_name: 'Rohan Coach', trainer_role: 'TRAINER', staff_status: 'ACTIVE', ...overrides };
}

export function buildSeededShiftRow(overrides: Partial<TrainerShiftJoinedRow> = {}): TrainerShiftJoinedRow {
  return {
    id: HARNESS_SHIFT_ID, staff_id: HARNESS_TRAINER_ID, trainer_name: 'Rohan Coach', trainer_role: 'TRAINER',
    day_of_week: 1, start_time: '06:00', end_time: '14:00', status: TrainerShiftStatus.ACTIVE,
    notes: null, location: 'Main Floor', substitute_staff_id: null, ...overrides,
  };
}

export function buildSeededShiftEntity(overrides: Partial<TrainerShiftEntity> = {}): TrainerShiftEntity {
  const entity = new TrainerShiftEntity();
  entity.id = HARNESS_SHIFT_ID; entity.gymId = HARNESS_GYM_ID; entity.branchId = HARNESS_BRANCH_ID;
  entity.staffId = HARNESS_TRAINER_ID; entity.dayOfWeek = 1; entity.startTime = '06:00'; entity.endTime = '14:00';
  entity.status = TrainerShiftStatus.ACTIVE; entity.notes = null; entity.location = 'Main Floor'; entity.substituteStaffId = null;
  Object.assign(entity, overrides);
  return entity;
}
