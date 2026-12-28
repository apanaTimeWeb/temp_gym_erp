// RESPONSIBILITY: Owns strict TypeScript wire, DB row, and command envelope types for operations-member-attendance (Rule 62).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> ApiSuccess<T>.

import type {
  MemberAttendanceDbMethod,
  MemberAttendanceDbSessionType,
  MemberAttendanceWireSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawMemberAttendanceStaffRow {
  id: string;
  primary_branch_id: string;
  branch_timezone: string | null;
}

export interface RawMemberAttendanceMemberRow {
  id: string;
  branch_id: string;
  full_name: string;
  phone: string;
  is_assigned: boolean;
}

export interface RawMemberAttendanceRecordRow {
  id: string;
  subject_id: string;
  attendance_date: string | Date;
  status: string;
  check_in_at: string | Date | null;
  check_out_at: string | Date | null;
  session_type: MemberAttendanceDbSessionType | null;
  check_in_method: MemberAttendanceDbMethod | null;
  admin_notes: string | null;
  member_name: string | null;
  member_phone: string | null;
}

export interface RawMemberAttendanceCheckoutRow {
  id: string;
  branch_id: string;
  subject_id: string;
  attendance_date: string | Date;
  check_in_at: string | Date | null;
  check_out_at: string | Date | null;
  is_assigned: boolean;
}

export interface RawMemberAttendanceStatsRow {
  total_check_ins: number | string;
  member_check_ins: number | string;
  staff_check_ins: number | string;
}

export interface MemberAttendancePersonWire {
  id: string;
  name: string;
  phone?: string;
}

export interface MemberAttendanceRecordWire {
  id: string;
  type: 'MEMBER';
  date: string;
  checkIn?: string;
  checkOut?: string;
  durationMinutes?: number;
  checkInMethod?: string;
  notes?: string;
  sessionType?: MemberAttendanceWireSessionType;
  memberId: string;
  member?: MemberAttendancePersonWire;
}

export interface MemberAttendanceListWire {
  attendance: MemberAttendanceRecordWire[];
  total: number;
  page: number;
  limit: number;
}

export interface MemberAttendanceStatsWire {
  totalCheckIns: number;
  memberCheckIns: number;
  staffCheckIns: number;
}

export interface MemberAttendanceBasicWire {
  id: string;
  name: string;
  phone?: string;
}

export interface MemberAttendancePaginatedResult {
  data: MemberAttendanceListWire;
  meta: PaginationMeta;
  message: string;
}

export interface MemberAttendanceSimpleResult<T> {
  data: T;
  message: string;
}

export interface MemberAttendanceDateBounds {
  today: string;
  startDate: string | null;
  endDate: string | null;
}

export type MemberAttendanceCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

export interface MemberAttendanceCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: MemberAttendanceCommandEnvelope<T>;
}

export interface InsertMemberAttendanceInput {
  gymId: string;
  branchId: string;
  memberId: string;
  trainerId: string;
  attendanceDate: string;
  checkInAt: Date;
  checkOutAt: Date | null;
  sessionType: MemberAttendanceDbSessionType | null;
  checkInMethod: MemberAttendanceDbMethod;
  adminNotes: string | null;
}
