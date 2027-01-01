// RESPONSIBILITY: Declares pure framework-free domain models for gyms-branches-directory with zero ORM/Nest imports (Rule 89).
// FLOW: Mapper converts Raw SQL/Entity -> DomainModel -> Service -> Mapper converts to ResponseDTO.

import type {
  BranchMemberDirectoryStatus,
  BranchStaffDirectoryStatus,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

/** Pure domain model for a settled branch revenue line item (Rule 109 minor units). */
export interface BranchRevenueLineDomain {
  readonly id: string;
  readonly label: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly method: string;
  readonly date: string;
}

/** Pure domain model for an approved branch expense line item (Rule 109 minor units). */
export interface BranchExpenseLineDomain {
  readonly id: string;
  readonly label: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly category: string;
  readonly date: string;
}

/** Pure domain model for a staff entry inside the branch detail drawer. */
export interface BranchStaffMemberDomain {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly shift: string;
  readonly status: BranchStaffDirectoryStatus;
}

/** Pure domain model for a member entry inside the branch detail drawer. */
export interface BranchStudentMemberDomain {
  readonly id: string;
  readonly name: string;
  readonly plan: string;
  readonly status: BranchMemberDirectoryStatus;
  readonly joinDate: string;
}

/**
 * Pure domain aggregate representing a gym branch directory card and optional detail breakdowns.
 * Zero TypeORM decorators or HTTP DTO concerns leak into this model (Rule 89).
 */
export interface AdminGymsBranchesDirectoryDomain {
  readonly id: string;
  readonly name: string;
  readonly branchCode: string;
  readonly gstNumber: string | null;
  readonly address: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly location: string;
  readonly contactPhone: string | null;
  readonly contactEmail: string | null;
  readonly openingTime: string | null;
  readonly closingTime: string | null;
  readonly maxCapacity: number | null;
  readonly currentOccupancy: number;
  readonly timezone: string;
  readonly currency: string;
  readonly status: BranchStatus;
  readonly isPrimary: boolean;
  readonly revenueMinor: number;
  readonly expensesMinor: number;
  readonly studentsCount: number;
  readonly staffCount: number;
  readonly revenueItems?: readonly BranchRevenueLineDomain[];
  readonly expenseItems?: readonly BranchExpenseLineDomain[];
  readonly staffList?: readonly BranchStaffMemberDomain[];
  readonly studentList?: readonly BranchStudentMemberDomain[];
}
