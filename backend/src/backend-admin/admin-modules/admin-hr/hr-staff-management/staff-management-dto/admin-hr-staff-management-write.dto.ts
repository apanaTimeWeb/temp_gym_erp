// RESPONSIBILITY: Strict create/update DTOs for staff CRUD (forbids Finance-owned advanceSalary/currentDue).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { HR_STAFF_PATTERNS } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';
import {
  StaffGender,
  StaffSalaryType,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-repositories/staff.entity';

const ISO_CURRENCY = /^[A-Z]{3}$/;

/** Strict payload DTO for POST /api/v1/admin/hr/staff (integer minor units per Rule 109). */
export class CreateStaffDto {
  @ApiPropertyOptional({ maxLength: 32 }) @IsOptional() @IsString() @MaxLength(32) employeeId?: string;
  @ApiProperty({ minLength: 2, maxLength: 120 }) @IsString() @MinLength(2) @MaxLength(120) @Matches(HR_STAFF_PATTERNS.NAME) name!: string;
  @ApiProperty({ maxLength: 254 }) @IsEmail() @MaxLength(254) email!: string;
  @ApiProperty({ pattern: '^\\d{10}$' }) @IsString() @Matches(HR_STAFF_PATTERNS.PHONE_10) phone!: string;
  @ApiProperty({ minLength: 2, maxLength: 40 }) @IsString() @MinLength(2) @MaxLength(40) role!: string;
  @ApiProperty({ minimum: 0, description: 'Integer minor units (paise/cents).' }) @IsInt() @Min(0) @Max(2147483647) salary!: number;
  @ApiPropertyOptional({ default: 'INR' }) @IsOptional() @IsString() @Matches(ISO_CURRENCY) currency?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) branch?: string;
  @ApiPropertyOptional({ description: 'Primary branch UUID inside caller gym.' }) @IsOptional() @IsString() @MaxLength(64) primaryBranchId?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) assignedBranches?: string[];
  @ApiProperty({ enum: StaffGender }) @IsEnum(StaffGender) gender!: StaffGender;
  @ApiPropertyOptional({ maxLength: 300 }) @IsOptional() @IsString() @MaxLength(300) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) joinDate?: string;
  @ApiPropertyOptional({ description: 'Never stored in TENANT_DB.staff; provisions linked MASTER_DB login account.' })
  @IsOptional() @ValidateIf((_, v) => v !== undefined && v !== null && v !== '') @IsString() @MinLength(8) @MaxLength(128) temporaryPassword?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) aadhaar?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(320) upiId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) bankAccountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) bankName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) ifscCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) panNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) emergencyContactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) emergencyContactPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) department?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) contractType?: string;
  @ApiPropertyOptional({ enum: StaffSalaryType }) @IsOptional() @IsEnum(StaffSalaryType) salaryType?: StaffSalaryType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) paymentCycle?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) certifications?: string[];
}

/** Strict partial payload DTO for PATCH /api/v1/admin/hr/staff/:id (Finance balances forbidden). */
export class UpdateStaffDto {
  @ApiPropertyOptional({ description: 'Optional echoed path ID (never mutates PK).' }) @IsOptional() @IsString() @MaxLength(64) id?: string;
  @ApiPropertyOptional({ maxLength: 32 }) @IsOptional() @IsString() @MaxLength(32) employeeId?: string;
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 }) @IsOptional() @IsString() @MinLength(2) @MaxLength(120) @Matches(HR_STAFF_PATTERNS.NAME) name?: string;
  @ApiPropertyOptional({ maxLength: 254 }) @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @ApiPropertyOptional({ pattern: '^\\d{10}$' }) @IsOptional() @IsString() @Matches(HR_STAFF_PATTERNS.PHONE_10) phone?: string;
  @ApiPropertyOptional({ minLength: 2, maxLength: 40 }) @IsOptional() @IsString() @MinLength(2) @MaxLength(40) role?: string;
  @ApiPropertyOptional({ minimum: 0 }) @IsOptional() @IsInt() @Min(0) @Max(2147483647) salary?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(ISO_CURRENCY) currency?: string;
  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) branch?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) primaryBranchId?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) assignedBranches?: string[];
  @ApiPropertyOptional({ enum: StaffGender }) @IsOptional() @IsEnum(StaffGender) gender?: StaffGender;
  @ApiPropertyOptional({ maxLength: 300 }) @IsOptional() @IsString() @MaxLength(300) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) joinDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) terminationDate?: string;
  @ApiPropertyOptional({ description: 'Optional temporary password to provision or reset linked login account (never stored in TENANT_DB.staff).' })
  @IsOptional() @ValidateIf((_, v) => v !== undefined && v !== null && v !== '') @IsString() @MinLength(8) @MaxLength(128) temporaryPassword?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) aadhaar?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(320) upiId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) bankAccountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) bankName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) ifscCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) panNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) emergencyContactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) emergencyContactPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) department?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) contractType?: string;
  @ApiPropertyOptional({ enum: StaffSalaryType }) @IsOptional() @IsEnum(StaffSalaryType) salaryType?: StaffSalaryType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) paymentCycle?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) certifications?: string[];
}

/** Validated decision payload for PATCH /api/v1/admin/hr/staff/leaves/:id. */
export class DecideLeaveRequestDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsString()
  @IsIn(['APPROVED', 'REJECTED'])
  status!: 'APPROVED' | 'REJECTED';
}
