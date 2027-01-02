// RESPONSIBILITY: Defines feature-local TypeScript contracts for branches_directory; it does not invent fields beyond the verified source/schema contract.
// DATA FLOW: URL/API schema and module state → typed contracts → feature API/hooks/components/tests (admin_branches/branches_directory/types/AdminGymsBranchesDirectoryTypes.ts)

export interface BranchExpenseItem { id: string; label: string; amount: number; currency?: string; category: string; date: string; }
export interface BranchRevenueItem { id: string; label: string; amount: number; currency?: string; method: string; date: string; }
export type AdminBranchStaffStatus = 'active' | 'on-leave' | 'inactive';
export type AdminBranchStudentStatus = 'active' | 'frozen' | 'expired' | 'inactive';
export type AdminBranchStatus = 'active' | 'inactive';
export type AdminBranchWireStatus = 'ACTIVE' | 'INACTIVE';

export interface BranchStaffMember { id: string; name: string; role: string; shift: string; status: AdminBranchStaffStatus; }
export interface BranchStudent { id: string; name: string; plan: string; status: AdminBranchStudentStatus; joinDate: string; }

export interface Branch {
  id: string;
  name: string;
  branchCode?: string;
  gstNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  location: string;
  timezone?: string;
  isPrimary?: boolean;
  contactPhone?: string;
  contactEmail?: string;
  openingTime?: string;
  closingTime?: string;
  maxCapacity?: number;
  currentOccupancy?: number;
  equipmentCount?: number;
  status: AdminBranchStatus;
  currency?: string;
  revenue: number;
  expenses: number;
  studentsCount: number;
  staffCount: number;
  expenseItems?: BranchExpenseItem[];
  revenueItems?: BranchRevenueItem[];
  staffList?: BranchStaffMember[];
  studentList?: BranchStudent[];
}

export interface CreateBranchPayload {
  name: string;
  code: string;
  gstNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  maxCapacity?: number | null;
  timezone?: string;
  currency?: string;
  isPrimary?: boolean;
}

export interface UpdateBranchPayload {
  name?: string;
  code?: string;
  gstNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  maxCapacity?: number | null;
  timezone?: string;
  isPrimary?: boolean;
}

export interface UpdateBranchStatusPayload {
  status: AdminBranchWireStatus;
  reason?: string | null;
}

