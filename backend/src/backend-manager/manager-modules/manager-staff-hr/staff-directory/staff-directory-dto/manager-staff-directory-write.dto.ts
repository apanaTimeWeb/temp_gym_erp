// RESPONSIBILITY: Validated write DTOs for staff create & update with encrypted KYC inputs (Rules 10, 53, 82A, 109).
// FLOW: ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  STAFF_DIR_GENDERS,
  STAFF_DIR_PAYMENT_CYCLES,
  STAFF_DIR_SALARY_TYPES,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';

const trimOnly = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;
const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;
const trimPlainArr = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? sanitizePlainText(v) : v)) : value;

class StaffMutableFieldsDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(120) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(24) phone?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(40) role?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647) salary?: number;
  @ApiPropertyOptional({ enum: STAFF_DIR_GENDERS }) @IsOptional() @IsIn(STAFF_DIR_GENDERS) gender?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(300) address?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(80) department?: string;
  @ApiPropertyOptional({ enum: STAFF_DIR_SALARY_TYPES }) @IsOptional() @IsIn(STAFF_DIR_SALARY_TYPES) salaryType?: string;
  @ApiPropertyOptional({ enum: STAFF_DIR_PAYMENT_CYCLES }) @IsOptional() @IsIn(STAFF_DIR_PAYMENT_CYCLES) paymentCycle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) joinDate?: string;
  @ApiPropertyOptional({ description: 'Optional temporary password to provision or reset Manager/Trainer login (never stored in TENANT_DB.staff).' })
  @IsOptional() @ValidateIf((_, v) => v !== undefined && v !== null && v !== '') @IsString() @MinLength(8) @MaxLength(128) temporaryPassword?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) aadhaar?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) panNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) bankAccountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(120) bankName?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(20) ifscCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) upiId?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(120) emergencyContactName?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimOnly) @IsString() @MaxLength(20) @ValidateIf((_, v) => v !== undefined && v !== null && v !== '') @Matches(/^\+?[0-9\s\-()]{7,20}$/, { message: 'Emergency contact phone must be a valid phone number.' }) emergencyContactPhone?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @Transform(trimPlainArr) @IsArray() @IsString({ each: true }) certifications?: string[];
}

export class CreateStaffDto extends StaffMutableFieldsDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(120) declare name: string;
  @ApiProperty() @IsEmail() @MaxLength(254) declare email: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(24) declare phone: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(40) declare role: string;
}

export class UpdateStaffDto extends StaffMutableFieldsDto {
  @ApiPropertyOptional() @ValidateIf((_, v) => v !== undefined) @Transform(trimPlain) @IsString() @IsNotEmpty() @MaxLength(120) declare name?: string;
}
