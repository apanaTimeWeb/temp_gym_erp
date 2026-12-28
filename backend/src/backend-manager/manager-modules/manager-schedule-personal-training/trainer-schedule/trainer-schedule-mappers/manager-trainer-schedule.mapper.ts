// RESPONSIBILITY: Pure SQL row -> wire mappers for trainer shifts & summaries (Rules 34, 82A, 95).
// FLOW: ReadRepo -> toTrainerShiftWire() -> ResponseInterceptor.

import {
  dowToDayWire,
  statusDbToWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-domain/manager-trainer-schedule.domain';

import type {
  TrainerShiftJoinedRow,
  TrainerShiftWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';

/** Projects joined DB shift row to exact FE `TrainerShift` wire contract. */
export function toTrainerShiftWire(row: TrainerShiftJoinedRow): TrainerShiftWire {
  return {
    id: row.id,
    trainerId: row.staff_id,
    trainerName: row.trainer_name,
    trainerRole: row.trainer_role,
    day: dowToDayWire(Number(row.day_of_week)),
    startTime: row.start_time,
    endTime: row.end_time,
    status: statusDbToWire(row.status),
    ...(row.notes !== null ? { notes: row.notes } : {}),
    ...(row.location !== null ? { location: row.location } : {}),
    ...(row.substitute_staff_id !== null ? { substituteTrainerId: row.substitute_staff_id } : {}),
  };
}
