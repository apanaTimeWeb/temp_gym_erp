// RESPONSIBILITY: Owns strict TypeScript wire, DB row, and command envelope types for operations-trainer-attendance (Rule 62).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type {
  TrainerAttendanceDbMethod,
  TrainerAttendanceSubjectType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawAttendanceStaffRow {
  id: string;
  primary_branch_id: string;
  full_name: string;
  phone: string;
  role_code: string;
  branch_timezone: string | null;
}

export interface RawAttendanceMemberLookupRow {
  id: string;
  branch_id: string;
  full_name: string;
  phone: string;
  is_assigned: boolean;
}

export interface RawAttendanceRecordRow {
  id: string;
  subject_type: TrainerAttendanceSubjectType;
  subject_id: string;
  attendance_date: string | Date;
  status: string;
  check_in_at: string | Date | null;
  check_out_at: string | Date | null;
  check_in_method: TrainerAttendanceDbMethod | null;
  admin_notes: string | null;
  member_name: string | null;
  member_phone: string | null;
  staff_name: string | null;
  staff_phone: string | null;
}

export interface RawAttendanceStatsRow {
  total_check_ins: number | string;
  member_check_ins: number | string;
  staff_check_ins: number | string;
}

export interface RawOpenStaffAttendanceRow {
  id: string;
  branch_id: string;
  attendance_date: string | Date;
  check_in_at: string | Date | null;
  check_out_at: string | Date | null;
}

export interface TrainerAttendancePersonWire {
  id: string;
  name: string;
  phone?: string;
}

export interface TrainerAttendanceRecordWire {
  id: string;
  type: TrainerAttendanceSubjectType;
  date: string;
  checkIn?: string;
  checkOut?: string;
  durationMinutes?: number;
  checkInMethod?: string;
  notes?: string;
  staffId?: string;
  memberId?: string;
  member?: TrainerAttendancePersonWire;
  staff?: TrainerAttendancePersonWire;
}

export interface TrainerAttendanceListWire {
  attendance: TrainerAttendanceRecordWire[];
  total: number;
  page: number;
  limit: number;
}

export interface TrainerAttendanceStatsWire {
  totalCheckIns: number;
  memberCheckIns: number;
  staffCheckIns: number;
}

export interface TrainerAttendanceMemberBasicWire {
  id: string;
  name: string;
  phone?: string;
}

export interface TrainerAttendancePaginatedResult {
  data: TrainerAttendanceListWire;
  meta: PaginationMeta;
  message: string;
}

export interface TrainerAttendanceSimpleResult<T> {
  data: T;
  message: string;
}

export interface AttendanceDateBounds {
  today: string;
  startDate: string | null;
  endDate: string | null;
}

export type TrainerAttendanceCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

export interface TrainerAttendanceCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: TrainerAttendanceCommandEnvelope<T>;
}

export interface CreateAttendanceInsertInput {
  gymId: string;
  branchId: string;
  subjectType: TrainerAttendanceSubjectType;
  subjectId: string;
  attendanceDate: string;
  checkInAt: Date;
  checkOutAt: Date | null;
  checkInMethod: TrainerAttendanceDbMethod;
  trainerId: string | null;
  staffRoleLabel: string | null;
  adminNotes: string | null;
}
