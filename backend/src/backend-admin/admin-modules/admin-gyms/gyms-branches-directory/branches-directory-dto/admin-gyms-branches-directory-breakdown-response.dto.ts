// RESPONSIBILITY: Defines OpenAPI-annotated breakdown row DTOs for branch detail drawer views (Rules 12, 75, 82A, 109, 116).
// FLOW: Domain breakdown items -> Mapper -> breakdown DTOs -> AdminGymsBranchesDirectoryResponseDto.

import { ApiProperty } from '@nestjs/swagger';

import {
  BranchMemberDirectoryStatus,
  BranchStaffDirectoryStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

/** Single settled payment row rendered inside the Revenue Breakdown drawer. */
export class AdminGymsBranchesRevenueItemDto {
  @ApiProperty({ description: 'Payment UUID.' })
  id!: string;

  @ApiProperty({ description: 'Display label derived from reference code or default label.' })
  label!: string;

  @ApiProperty({ description: 'Integer minor units (paise/cents) including fee (Rule 109).' })
  amount!: number;

  @ApiProperty({ example: 'INR', description: 'ISO-4217 currency code (Rule 109).' })
  currency!: string;

  @ApiProperty({ example: 'UPI', description: 'Individual payment method enum value (Rule 118).' })
  method!: string;

  @ApiProperty({ example: '2026-09-18', description: 'Payment date in branch IANA timezone.' })
  date!: string;
}

/** Single approved expense row rendered inside the Expense Breakdown drawer. */
export class AdminGymsBranchesExpenseItemDto {
  @ApiProperty({ description: 'Expense UUID.' })
  id!: string;

  @ApiProperty({ description: 'Expense title.' })
  label!: string;

  @ApiProperty({ description: 'Integer minor units (paise/cents) (Rule 109).' })
  amount!: number;

  @ApiProperty({ example: 'INR', description: 'ISO-4217 currency code (Rule 109).' })
  currency!: string;

  @ApiProperty({ example: 'Utilities', description: 'Expense category.' })
  category!: string;

  @ApiProperty({ example: '2026-09-12', description: 'Date-only expense date (YYYY-MM-DD).' })
  date!: string;
}

/** Single branch staff row rendered inside the Staff List drawer. */
export class AdminGymsBranchesStaffItemDto {
  @ApiProperty({ description: 'Staff UUID.' })
  id!: string;

  @ApiProperty({ description: 'Staff full name.' })
  name!: string;

  @ApiProperty({ description: 'Staff designation or role code.' })
  role!: string;

  @ApiProperty({ example: '06:00-14:00', description: 'Assigned trainer shift window or Unscheduled.' })
  shift!: string;

  @ApiProperty({ enum: BranchStaffDirectoryStatus, description: 'Canonical staff status (Rule 95).' })
  status!: BranchStaffDirectoryStatus;
}

/** Single member row rendered inside the Members drawer. */
export class AdminGymsBranchesStudentItemDto {
  @ApiProperty({ description: 'Member UUID.' })
  id!: string;

  @ApiProperty({ description: 'Member full name.' })
  name!: string;

  @ApiProperty({ description: 'Latest membership plan name or No Active Plan.' })
  plan!: string;

  @ApiProperty({ enum: BranchMemberDirectoryStatus, description: 'Canonical member status (Rule 95).' })
  status!: BranchMemberDirectoryStatus;

  @ApiProperty({ example: '2026-02-04', description: 'Date-only join date (YYYY-MM-DD).' })
  joinDate!: string;
}
