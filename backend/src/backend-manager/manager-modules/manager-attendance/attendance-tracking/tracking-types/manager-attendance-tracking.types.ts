// RESPONSIBILITY: Local read-model, wire & audit types for attendance-tracking (Rules 0H, 82A).
import type {
  DbAttendanceStatus,
  DbCheckInMethod,
  DbSessionType,
  DbSubjectType,
  WireAttendanceStatus,
  WireCheckInMethod,
  WireMemberStatus,
  WireSessionType,
  WireStaffStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface AttendanceDateWindow {
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
}

export interface RawAttendanceRow {
  readonly id: string;
  readonly subject_type: DbSubjectType;
  readonly subject_id: string;
  readonly attendance_date: string | Date;
  readonly status: DbAttendanceStatus;
  readonly check_in_at: string | Date | null;
  readonly check_out_at: string | Date | null;
  readonly session_type: DbSessionType | null;
  readonly check_in_method: DbCheckInMethod | null;
  readonly trainer_id: string | null;
  readonly trainer_name: string | null;
  readonly member_name: string | null;
  readonly staff_name: string | null;
}

export interface AttendanceWire {
  readonly id: string;
  readonly memberId?: string;
  readonly staffId?: string;
  readonly date: string;
  readonly type: DbSubjectType;
  readonly status: WireAttendanceStatus;
  readonly checkIn?: string;
  readonly checkOut?: string;
  readonly checkOutTime?: string;
  readonly trainerId?: string;
  readonly trainerName?: string;
  readonly sessionType?: WireSessionType;
  readonly member?: { readonly name: string };
  readonly staff?: { readonly name: string };
  readonly durationMinutes?: number;
  readonly checkInMethod?: WireCheckInMethod;
}

export interface AttendanceStatsWire {
  readonly totalCheckIns: number;
  readonly memberCheckIns: number;
  readonly staffCheckIns: number;
}

export interface RawMemberSnapshotRow {
  readonly id: string;
  readonly full_name: string;
  readonly phone: string | null;
  readonly status: string;
  readonly plan_name: string | null;
  readonly joined_date: string | Date | null;
}

export interface MemberSnapshotWire {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly status: WireMemberStatus;
  readonly planName?: string;
  readonly joinDate?: string;
}

export interface RawStaffSnapshotRow {
  readonly id: string;
  readonly full_name: string;
  readonly role_code: string | null;
  readonly designation: string | null;
  readonly phone: string | null;
  readonly status: string;
}

export interface StaffSnapshotWire {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly phone: string;
  readonly status: WireStaffStatus;
}

export interface AttendanceListFilter {
  readonly gymId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly date?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly month?: string;
  readonly status?: DbAttendanceStatus;
  readonly type?: DbSubjectType;
}

export interface AttendanceListServiceResult {
  readonly data: { readonly attendances: AttendanceWire[]; readonly total: number };
  readonly meta: PaginationMeta;
}

export interface SubjectOwnerRow {
  readonly id: string;
  readonly branch_id: string;
  readonly full_name: string;
  readonly role_code?: string | null;
  readonly status?: string | null;
  readonly is_blacklisted?: boolean;
}

export interface LockedAttendanceRow {
  readonly id: string;
  readonly branch_id: string;
  readonly subject_type: DbSubjectType;
  readonly subject_id: string;
  readonly attendance_date: string;
  readonly status: DbAttendanceStatus;
  readonly check_in_at: string | Date | null;
  readonly check_out_at: string | Date | null;
}

export interface AttendanceAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
