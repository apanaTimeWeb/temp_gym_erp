// RESPONSIBILITY: Strict TypeScript types for member_attendance_history.
export interface MemberAttendanceItem {
  readonly id: string;
  readonly date: string;
  readonly status: string;
  readonly checkInAt: string | null;
  readonly checkOutAt: string | null;
  readonly method: string;
  readonly sessionType?: string;
}

export interface MemberAttendanceCheckInResult {
  readonly alreadyCheckedIn: boolean;
  readonly id: string;
  readonly date: string;
  readonly status: string;
  readonly checkInAt: string | null;
}

export interface MemberAttendanceQueryTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}
