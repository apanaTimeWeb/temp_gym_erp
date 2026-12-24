// RESPONSIBILITY: Pure TypeScript wire, query, and persistence contracts for hr-staff-management.
// FLOW: Repositories -> mappers -> services -> controllers using shared local contracts.

import type {
  StaffGender,
  StaffSalaryType,
  StaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Canonical masked staff wire contract (integer minor units + ISO-4217 currency per Rule 109). */
export interface StaffWire {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  salary: number;
  currency: string;
  branch: string;
  primaryBranchId: string;
  assignedBranches: string[];
  gender: StaffGender;
  address?: string;
  aadhaar?: string;
  upiId?: string;
  bankAccountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  panNumber?: string;
  advanceSalary: number;
  currentDue: number;
  joinDate: string;
  joiningDate: string;
  isActive: boolean;
  status: StaffStatus;
  salaryType: StaffSalaryType;
  paymentCycle?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  department?: string;
  certifications: string[];
  contractType?: string;
  terminationDate?: string;
}

/** Paginated list result returned by GET /api/v1/admin/hr/staff. */
export interface StaffListResult {
  data: { staff: StaffWire[]; total: number };
  meta: PaginationMeta;
  message: string;
}

/** Raw row returned from parameterized TENANT_DB.staff read queries with read-only Finance subqueries. */
export interface RawStaffRow {
  id: string;
  gym_id: string;
  primary_branch_id: string;
  branch_name: string;
  employee_code: string;
  full_name: string;
  email: string;
  phone: string;
  role_code: string;
  gender: string;
  address: string | null;
  salary_minor: string | number;
  currency: string;
  salary_type: string;
  payment_cycle: string | null;
  aadhaar_encrypted: string | null;
  bank_account_encrypted: string | null;
  upi_id_encrypted: string | null;
  pan_encrypted: string | null;
  bank_name: string | null;
  ifsc_code: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  department: string | null;
  contract_type: string | null;
  certifications: unknown;
  status: StaffStatus;
  joined_date: Date | string | null;
  termination_date: Date | string | null;
  created_at: Date | string;
  assigned_branches: string[] | null;
  advance_salary_minor: string | number;
  current_due_minor: string | number;
}

/** Raw branch lookup row for tenant-scoped branch assignment validation. */
export interface RawBranchLookupRow {
  id: string;
  name: string;
  currency: string;
}

/** Idempotent mutation response envelope matching host ApiSuccess<T>. */
export interface IdempotentStaffResult<T> {
  replayed: boolean;
  statusCode: number;
  body: {
    success: true;
    message: string;
    data: T;
    requestId: string;
  };
}
