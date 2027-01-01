// RESPONSIBILITY: Declares raw SQL row interfaces and resolved window types for gyms-branches-directory (Rules 4, 70).
// FLOW: ReadRepository -> raw row shapes -> Mapper -> pure DomainModel -> ResponseDTO.

import type { BranchStatus } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

/** Resolved tenant-timezone date window bridging timestamptz and date-only comparisons (Rules 71 & 124). */
export interface ResolvedBranchDateWindow {
  readonly range: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly todayInBranchTz: string;
  readonly timezone: string;
  readonly startInstantUtc: Date;
  readonly endExclusiveInstantUtc: Date;
}

/** Raw SQL projection returned from TENANT_DB.branches plus fan-out-free LATERAL aggregates. */
export interface RawBranchSummaryRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly gst_number: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly opening_time: string | null;
  readonly closing_time: string | null;
  readonly max_capacity: number | null;
  readonly timezone: string;
  readonly currency: string;
  readonly is_primary: boolean;
  readonly is_active: boolean;
  readonly gross_revenue_minor: string;
  readonly refunds_minor: string;
  readonly expenses_minor: string;
  readonly students_count: number;
  readonly staff_count: number;
  readonly current_occupancy: number;
}

/** Raw SQL projection for recent settled payments in a single branch. */
export interface RawBranchRevenueItemRow {
  readonly id: string;
  readonly reference_code: string | null;
  readonly amount_minor: string;
  readonly currency: string;
  readonly method: string;
  readonly tx_date: string;
}

/** Raw SQL projection for recent approved expenses in a single branch. */
export interface RawBranchExpenseItemRow {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly amount_minor: string;
  readonly currency: string;
  readonly expense_date: string;
}

/** Raw SQL projection for active branch staff with latest trainer shift window. */
export interface RawBranchStaffItemRow {
  readonly id: string;
  readonly full_name: string;
  readonly role_code: string;
  readonly designation: string | null;
  readonly status: string;
  readonly shift_start: string | null;
  readonly shift_end: string | null;
}

/** Raw SQL projection for branch members with latest subscription plan name. */
export interface RawBranchStudentItemRow {
  readonly id: string;
  readonly full_name: string;
  readonly plan_name: string | null;
  readonly status: string;
  readonly join_date: string;
}

/** Normalized filter payload passed from QueryService into ReadRepository. */
export interface BranchListRepositoryFilters {
  readonly search?: string;
  readonly status?: BranchStatus;
  readonly startDate: string;
  readonly endDate: string;
  readonly startInstantUtc: Date;
  readonly endExclusiveInstantUtc: Date;
  readonly todayInBranchTz: string;
}

/** Parameters passed when computing detail breakdown collections for one branch. */
export interface BranchDetailBreakdownFilters {
  readonly branchId: string;
  readonly currency: string;
  readonly timezone: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly startInstantUtc: Date;
  readonly endExclusiveInstantUtc: Date;
}
