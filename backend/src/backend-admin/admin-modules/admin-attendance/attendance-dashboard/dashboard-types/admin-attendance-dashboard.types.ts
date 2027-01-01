// RESPONSIBILITY: Internal raw PG row types and public wire contracts for attendance-dashboard (Rule 35, 118).
// FLOW: Repositories -> Raw*Row -> Mappers -> *Wire -> Services/Controllers.

import type {
  StaffAttendanceRole,
  StaffAttendanceShift,
  StaffAttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import type {
  AttendanceCheckInMethod,
  AttendanceSessionType,
  AttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public masked member attendance row. */
export interface MemberAttendanceWire {
  readonly id: string;
  readonly memberId: string;
  readonly memberName: string;
  readonly memberPhone: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly checkInTime: string | null;
  readonly checkOutTime: string | null;
  readonly date: string;
  readonly status: AttendanceStatus;
  readonly planName: string;
  readonly trainerId?: string;
  readonly trainerName?: string;
  readonly sessionType?: AttendanceSessionType;
  readonly checkInMethod?: AttendanceCheckInMethod;
}

/** Public attendance summary KPIs sourced strictly from TENANT_DB.attendance_records. */
export interface AttendanceSummaryWire {
  readonly todayTotal: number;
  readonly todayPresent: number;
  readonly todayLate: number;
  readonly weeklyAverage: number;
  readonly peakHour: string;
  readonly trendVsLastWeek: number;
  readonly uniqueMembersThisMonth: number;
}

/** Public trend series point (`YYYY-MM-DD`, check-in count). */
export interface AttendanceTrendPointWire {
  readonly date: string;
  readonly count: number;
}

/** Minimal gym-scoped branch reference item. */
export interface AttendanceBranchRefWire {
  readonly id: string;
  readonly name: string;
}

/** Public staff attendance record wire contract. */
export interface StaffAttendanceWire {
  readonly id: string;
  readonly staffId: string;
  readonly name: string;
  readonly role: StaffAttendanceRole;
  readonly branchName: string;
  readonly shift: StaffAttendanceShift;
  readonly checkInTime: string;
  readonly checkOutTime: string | null;
  readonly duration: string;
  readonly status: StaffAttendanceStatus;
  readonly date: string;
  readonly adminNotes: string | null;
}

/** Public staff roster option for manual attendance modal. */
export interface StaffOptionWire {
  readonly id: string;
  readonly name: string;
  readonly role: StaffAttendanceRole;
  readonly branchName: string;
  readonly shift: StaffAttendanceShift;
}

/** Staff attendance list payload matching FE `{ items, counts }`. */
export interface StaffAttendanceListData {
  readonly items: StaffAttendanceWire[];
  readonly counts: {
    readonly total: number;
    readonly present: number;
    readonly late: number;
    readonly onLeave: number;
  };
}

export interface PaginatedResponse<T> {
  readonly data: T;
  readonly meta: PaginationMeta;
  readonly message: string;
}

export interface AttendanceDateWindow {
  readonly startDate: string;
  readonly endDate: string;
  readonly today: string;
  readonly monthStart: string;
  readonly timezone: string;
}

export interface RawMemberAttendanceRow {
  readonly id: string;
  readonly member_id: string;
  readonly member_name: string;
  readonly member_phone: string;
  readonly branch_id: string;
  readonly branch_name: string;
  readonly check_in_at: Date | string | null;
  readonly check_out_at: Date | string | null;
  readonly attendance_date: Date | string;
  readonly status: AttendanceStatus;
  readonly plan_name: string | null;
  readonly trainer_id: string | null;
  readonly trainer_name: string | null;
  readonly session_type: AttendanceSessionType | null;
  readonly check_in_method: AttendanceCheckInMethod | null;
}

export interface RawStaffAttendanceRow {
  readonly id: string;
  readonly staff_id: string;
  readonly staff_name: string;
  readonly staff_role_label: string | null;
  readonly role_code: string | null;
  readonly branch_name: string;
  readonly shift_label: string | null;
  readonly check_in_at: Date | string | null;
  readonly check_out_at: Date | string | null;
  readonly attendance_date: Date | string;
  readonly status: AttendanceStatus;
  readonly admin_notes: string | null;
}

export interface AttendanceAuditEventInput {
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
