// RESPONSIBILITY: Internal SQL row, mutation, and safe FE-matching wire types for staff-directory (zero raw KYC exposure).
// FLOW: Repositories -> QueryService/Orchestrator -> Mappers -> ApiSuccess<T>.

import type { PaginationMeta } from '@/core/types/pagination.types';

/** Safe staff wire DTO matching FE `staffSchema` (Rule 53: raw decrypted KYC never returned). */
export interface StaffWire {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  salary: number;
  branch: string;
  gender: string;
  joinDate: string;
  isActive: boolean;
  salaryType: 'Monthly' | 'Daily';
  paymentCycle?: 'Monthly' | 'Bi-Weekly' | 'Weekly';
  currentDue: number;
  advanceSalary: number;
  address?: string;
  department?: string;
  bankName?: string;
  ifscCode?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  certifications?: string[];
  hasAadhaar?: boolean;
  hasPan?: boolean;
  hasBankAccount?: boolean;
  hasUpiId?: boolean;
}

export interface StaffAttendanceWire {
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: string;
}

export interface StaffRawRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role_code: string;
  salary_minor: number | string;
  branch_name: string | null;
  gender: string;
  address: string | null;
  department: string | null;
  bank_name: string | null;
  ifsc_code: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  certifications: string[] | null;
  salary_type: string;
  payment_cycle: string | null;
  status: string;
  joined_date: Date | string | null;
  created_at: Date | string;
  current_due_minor: number | string;
  advance_minor: number | string;
  has_aadhaar: boolean;
  has_pan: boolean;
  has_bank_account: boolean;
  has_upi_id: boolean;
}

export interface StaffAttendanceRawRow {
  attendance_date: Date | string;
  check_in_at: Date | string | null;
  check_out_at: Date | string | null;
  status: string;
}

export interface StaffPaginatedResult<T> {
  data: T;
  meta: PaginationMeta;
  message: string;
}

export interface StaffAuditEventInput {
  eventName: string;
  gymId: string;
  branchId: string;
  aggregateId: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  eventPayload: Record<string, unknown>;
}
