// RESPONSIBILITY: Defines strictly typed contracts for staff & manager attendance records, queries, and mutations (zero mock data).
// DATA FLOW: API/Zod schema → typed DTOs and records → staff attendance hooks & components.

export type StaffAttendanceRole =
  | 'MANAGER'
  | 'SENIOR_TRAINER'
  | 'TRAINER'
  | 'FRONT_DESK'
  | 'MAINTENANCE';

export type StaffAttendanceRoleFilter = 'ALL' | 'MANAGER' | 'STAFF';

export type StaffAttendanceShift = 'MORNING' | 'EVENING' | 'GENERAL';

export type StaffAttendanceStatus = 'PRESENT' | 'LATE' | 'ON_LEAVE' | 'HALF_DAY';

export type StaffAttendanceStatusFilter = 'ALL' | StaffAttendanceStatus;

export interface StaffAttendanceRecord {
  id: string;
  staffId?: string;
  name: string;
  role: StaffAttendanceRole;
  branchName: string;
  shift: StaffAttendanceShift;
  checkInTime: string;
  checkOutTime: string | null;
  duration: string;
  status: StaffAttendanceStatus;
  date: string;
  adminNotes?: string | null;
}

export interface StaffReferenceOption {
  id: string;
  name: string;
  role: StaffAttendanceRole;
  branchName: string;
  shift: StaffAttendanceShift;
}

export interface StaffAttendanceSummaryCounts {
  total: number;
  present: number;
  late: number;
  onLeave: number;
}

export interface StaffAttendanceListData {
  items: StaffAttendanceRecord[];
  counts: StaffAttendanceSummaryCounts;
}

export interface StaffAttendanceQueryParams {
  page: number;
  limit: number;
  search?: string;
  role?: StaffAttendanceRoleFilter;
  branchName?: string;
  status?: StaffAttendanceStatusFilter;
}

export interface CreateStaffAttendanceDto {
  staffId?: string;
  name: string;
  role: StaffAttendanceRole;
  branchName: string;
  shift: StaffAttendanceShift;
  checkInTime: string;
  checkOutTime: string | null;
  status: StaffAttendanceStatus;
  date: string;
  adminNotes?: string;
}

export type UpdateStaffAttendanceDto = CreateStaffAttendanceDto;

export interface AdminAttendanceStaffManagerModalProps {
  isOpen: boolean;
  editingRecord: StaffAttendanceRecord | null;
  staffOptions: StaffReferenceOption[];
  staffOptionsPending: boolean;
  staffOptionsError?: boolean;
  onRetryStaffOptions?: () => void;
  branches: string[];
  branchError?: boolean;
  onRetryBranches?: () => void;
  isSubmitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (values: CreateStaffAttendanceDto, editingId?: string) => Promise<void>;
}
