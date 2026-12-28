// RESPONSIBILITY: Pure SQL-row to FE wire DTO mapper for trainer_leave_requests (Rules 34, 95).
// FLOW: ReadRepository / WriteRepository rows -> Mapper -> Wire DTOs.

import {
  computeLeaveTotalDays,
  formatLeaveCivilDate,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-domain/trainer-operations-leave-requests.domain';

import type {
  TrainerLeaveTypeValue,
  TrainerLeaveWireStatus,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';
import type {
  RawTrainerLeaveRow,
  TrainerLeaveRequestWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';

/** Maps a persisted TENANT_DB.trainer_leave_requests row into FE-contracted wire DTO. */
export function mapTrainerLeaveRowToWire(
  row: RawTrainerLeaveRow,
  options?: { leaveType?: TrainerLeaveTypeValue; attachmentUrl?: string },
): TrainerLeaveRequestWire {
  const startDate = formatLeaveCivilDate(row.start_date);
  const endDate = formatLeaveCivilDate(row.end_date);
  const createdAt = row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString();
  const status: TrainerLeaveWireStatus = row.status === 'APPROVED' || row.status === 'REJECTED' ? row.status : 'PENDING';
  return {
    id: row.id,
    trainerId: row.staff_id,
    startDate,
    endDate,
    reason: row.reason ?? '',
    leaveType: options?.leaveType ?? 'Other',
    status,
    totalDays: computeLeaveTotalDays(startDate, endDate),
    ...(options?.attachmentUrl ? { attachmentUrl: options.attachmentUrl } : {}),
    createdAt,
  };
}
