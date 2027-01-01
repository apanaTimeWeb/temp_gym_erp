// RESPONSIBILITY: TypeScript types and interfaces for Admin Attendance Dashboard.
// DATA FLOW: URL/API schema and module state → typed contracts → feature API/hooks/components/tests (admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes.ts)

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';
export type AdminAttendanceStatusFilter = AttendanceStatus | 'ALL';
export type AdminAttendanceSessionType = 'General' | 'PT' | 'Class';
export type AdminAttendanceViewTab = 'members' | 'staff';
export type AttendanceSortKey =
  | 'memberName'
  | 'branchName'
  | 'planName'
  | 'trainerName'
  | 'checkInTime'
  | 'checkOutTime'
  | 'duration'
  | 'status';
export type AttendanceSortDirection = 'asc' | 'desc';
export type DateRangeFilter =
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_YEAR'
  | 'CUSTOM';

export interface AdminAttendanceRecord {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  branchId: string;
  branchName: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  date: string;
  status: AttendanceStatus;
  planName: string;
  trainerId?: string;
  trainerName?: string;
  sessionType?: AdminAttendanceSessionType;
  checkInMethod?: 'QR' | 'Manual' | 'Biometric';
}

export interface AdminAttendanceSummary {
  todayTotal: number;
  todayPresent: number;
  todayLate: number;
  weeklyAverage: number;
  peakHour: string;
  trendVsLastWeek: number;
  uniqueMembersThisMonth: number;
}

export interface AdminAttendanceTrendPoint {
  date: string;
  count: number;
}
