// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for hr-staff-management (Rules 12, 82A, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  StaffGender,
  StaffSalaryType,
  StaffStatus,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';

import type { StaffWire } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';

/** Swagger schema for a single PII-masked staff member record. */
export class StaffResponseDto implements StaffWire {
  @ApiProperty() id!: string;
  @ApiProperty() employeeId!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() role!: string;
  @ApiProperty({ description: 'Integer minor units (Rule 109).' }) salary!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() branch!: string;
  @ApiProperty() primaryBranchId!: string;
  @ApiProperty({ type: [String] }) assignedBranches!: string[];
  @ApiProperty({ enum: StaffGender }) gender!: StaffGender;
  @ApiPropertyOptional() address?: string;
  @ApiPropertyOptional({ description: 'Always masked (••••XXXX).' }) aadhaar?: string;
  @ApiPropertyOptional({ description: 'Always masked.' }) upiId?: string;
  @ApiPropertyOptional({ description: 'Always masked (••••XXXX).' }) bankAccountNumber?: string;
  @ApiPropertyOptional() bankName?: string;
  @ApiPropertyOptional() ifscCode?: string;
  @ApiPropertyOptional({ description: 'Always masked (••••XXXX).' }) panNumber?: string;
  @ApiProperty({ description: 'Read-only minor-unit sum from salary_advances.' }) advanceSalary!: number;
  @ApiProperty({ description: 'Read-only minor-unit sum from staff_dues.' }) currentDue!: number;
  @ApiProperty() joinDate!: string;
  @ApiProperty() joiningDate!: string;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ enum: StaffStatus }) status!: StaffStatus;
  @ApiProperty({ enum: StaffSalaryType }) salaryType!: StaffSalaryType;
  @ApiPropertyOptional() paymentCycle?: string;
  @ApiPropertyOptional() emergencyContactName?: string;
  @ApiPropertyOptional() emergencyContactPhone?: string;
  @ApiPropertyOptional() department?: string;
  @ApiProperty({ type: [String] }) certifications!: string[];
  @ApiPropertyOptional() contractType?: string;
  @ApiPropertyOptional() terminationDate?: string;
}

/** Swagger schema for paginated staff list response data payload. */
export class StaffListDataResponseDto {
  @ApiProperty({ type: [StaffResponseDto] }) staff!: StaffResponseDto[];
  @ApiProperty() total!: number;
}
