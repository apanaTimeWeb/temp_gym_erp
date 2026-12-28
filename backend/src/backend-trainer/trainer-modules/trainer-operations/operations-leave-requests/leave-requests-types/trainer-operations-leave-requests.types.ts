// RESPONSIBILITY: Owns strict TypeScript wire, DB row, and command envelope types for operations-leave-requests (Rule 62).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type {
  TrainerLeaveDbStatus,
  TrainerLeaveTypeValue,
  TrainerLeaveWireStatus,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawLeaveStaffRow {
  id: string;
  primary_branch_id: string;
}

export interface RawTrainerLeaveRow {
  id: string;
  staff_id: string;
  start_date: string | Date;
  end_date: string | Date;
  reason: string | null;
  status: TrainerLeaveDbStatus;
  created_at: string | Date;
}

export interface TrainerLeaveRequestWire {
  id: string;
  trainerId: string;
  startDate: string;
  endDate: string;
  reason: string;
  leaveType: TrainerLeaveTypeValue;
  status: TrainerLeaveWireStatus;
  totalDays: number;
  attachmentUrl?: string;
  createdAt: string;
}

export interface TrainerLeavesPaginatedResult {
  data: TrainerLeaveRequestWire[];
  meta: PaginationMeta;
  message: string;
}

export type TrainerLeaveCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

export interface TrainerLeaveCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: TrainerLeaveCommandEnvelope<T>;
}

export interface InsertTrainerLeaveInput {
  gymId: string;
  branchId: string;
  staffId: string;
  startDate: string;
  endDate: string;
  reason: string;
}
