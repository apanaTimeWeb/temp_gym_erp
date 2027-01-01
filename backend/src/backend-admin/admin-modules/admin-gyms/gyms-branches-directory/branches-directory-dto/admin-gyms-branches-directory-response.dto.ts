// RESPONSIBILITY: Defines strictly typed OpenAPI-annotated response DTO for Branch list and detail payloads (Rules 12, 75, 82, 82A, 89, 109, 116).
// FLOW: DomainModel -> Mapper -> AdminGymsBranchesDirectoryResponseDto -> ResponseInterceptor -> ApiSuccess<T>.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { BranchStatus } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  AdminGymsBranchesExpenseItemDto,
  AdminGymsBranchesRevenueItemDto,
  AdminGymsBranchesStaffItemDto,
  AdminGymsBranchesStudentItemDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-breakdown-response.dto';

/**
 * Canonical Branch response DTO matching AdminGymsBranchesDirectorySchemas.ts + Rule 109 currency identity.
 * Never exposes internal `gymId` or raw ORM entity metadata (Rules 0G & 89).
 * Note: `equipmentCount` is intentionally omitted because no `equipment` table exists in TENANT_DB.
 */
export class AdminGymsBranchesDirectoryResponseDto {
  @ApiProperty({ description: 'Branch UUID.' })
  id!: string;

  @ApiProperty({ description: 'Branch display name.' })
  name!: string;

  @ApiPropertyOptional({ description: 'Short branch code unique per gym.' })
  branchCode?: string;

  @ApiPropertyOptional({ description: 'Branch GST / tax registration number.' })
  gstNumber?: string;

  @ApiPropertyOptional({ description: 'Full branch postal address.' })
  address?: string;

  @ApiPropertyOptional({ description: 'Branch city name.' })
  city?: string;

  @ApiPropertyOptional({ description: 'Branch state or province name.' })
  state?: string;

  @ApiProperty({ description: 'Resolved city/state display location.' })
  location!: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata', description: 'IANA business timezone for branch reporting.' })
  timezone?: string;

  @ApiPropertyOptional({ description: 'True when this branch is the primary headquarters branch.' })
  isPrimary?: boolean;

  @ApiPropertyOptional({ description: 'Branch phone (masked in list view, full in detail view; Rule 43).' })
  contactPhone?: string;

  @ApiPropertyOptional({ description: 'Branch email (masked in list view, full in detail view; Rule 43).' })
  contactEmail?: string;

  @ApiPropertyOptional({ example: '06:00', description: 'Branch daily opening time (HH:MM).' })
  openingTime?: string;

  @ApiPropertyOptional({ example: '22:00', description: 'Branch daily closing time (HH:MM).' })
  closingTime?: string;

  @ApiPropertyOptional({ description: 'Maximum simultaneous member capacity.' })
  maxCapacity?: number;

  @ApiProperty({ description: 'Current checked-in member occupancy today in branch timezone.' })
  currentOccupancy!: number;

  @ApiProperty({ example: 'INR', description: 'ISO-4217 currency code for revenue & expenses (Rule 109).' })
  currency!: string;

  @ApiProperty({ enum: BranchStatus, description: 'Canonical branch status (Rule 95).' })
  status!: BranchStatus;

  @ApiProperty({ description: 'Net recognized revenue in integer minor units (settled minus finalized refunds, Rule 118).' })
  revenue!: number;

  @ApiProperty({ description: 'Approved expenses in integer minor units (Rule 118).' })
  expenses!: number;

  @ApiProperty({ description: 'Total non-deleted, non-blacklisted members in branch.' })
  studentsCount!: number;

  @ApiProperty({ description: 'Total active/non-terminated staff assigned to branch.' })
  staffCount!: number;

  @ApiPropertyOptional({ type: () => [AdminGymsBranchesRevenueItemDto] })
  revenueItems?: AdminGymsBranchesRevenueItemDto[];

  @ApiPropertyOptional({ type: () => [AdminGymsBranchesExpenseItemDto] })
  expenseItems?: AdminGymsBranchesExpenseItemDto[];

  @ApiPropertyOptional({ type: () => [AdminGymsBranchesStaffItemDto] })
  staffList?: AdminGymsBranchesStaffItemDto[];

  @ApiPropertyOptional({ type: () => [AdminGymsBranchesStudentItemDto] })
  studentList?: AdminGymsBranchesStudentItemDto[];
}
