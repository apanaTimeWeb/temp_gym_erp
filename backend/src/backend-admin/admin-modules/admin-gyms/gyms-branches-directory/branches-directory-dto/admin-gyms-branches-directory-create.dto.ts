// RESPONSIBILITY: Validates branch creation payloads for POST /api/v1/admin/branches (Rules 26, 46, 72, 75, 109).
// FLOW: CommandController.createBranch -> ValidationPipe -> OrchestratorService.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { BRANCH_DIRECTORY_LIMITS } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

export const BRANCH_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]*$/;
export const BRANCH_TIME_24H_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
export const BRANCH_CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

export function cleanBranchText(value: unknown): unknown {
  return typeof value === 'string' ? sanitizePlainText(value) : value;
}

export function cleanBranchUpper(value: unknown): unknown {
  return typeof value === 'string' ? sanitizePlainText(value).toUpperCase() : value;
}

export function cleanNullableBranchText(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : null;
}

export function cleanNullableBranchUpper(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value).toUpperCase();
  return cleaned.length > 0 ? cleaned : null;
}

export function cleanNullableBranchPhone(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? normalizePhone(trimmed) : null;
}

export function cleanNullableBranchEmail(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? normalizeEmail(trimmed) : null;
}

/** Request DTO for creating a new gym branch (`POST /api/v1/admin/branches`). */
export class CreateBranchDto {
  @ApiProperty({ example: 'Bandra West HQ', minLength: 2, maxLength: 120 })
  @Transform(({ value }) => cleanBranchText(value))
  @IsString()
  @MinLength(BRANCH_DIRECTORY_LIMITS.MIN_BRANCH_NAME_LENGTH)
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_BRANCH_NAME_LENGTH)
  name!: string;

  @ApiProperty({ example: 'MUM-BW-01', minLength: 2, maxLength: 32 })
  @Transform(({ value }) => cleanBranchUpper(value))
  @IsString()
  @MinLength(BRANCH_DIRECTORY_LIMITS.MIN_BRANCH_CODE_LENGTH)
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_BRANCH_CODE_LENGTH)
  @Matches(BRANCH_CODE_PATTERN, {
    message: 'code must start with a letter or number and contain only A-Z, 0-9, hyphens, or underscores.',
  })
  code!: string;

  @ApiPropertyOptional({ example: '27AABCU9603R1ZM', maxLength: 20 })
  @Transform(({ value }) => cleanNullableBranchUpper(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_GST_LENGTH)
  gstNumber?: string | null;

  @ApiPropertyOptional({ example: '+919876543210', maxLength: 20 })
  @Transform(({ value }) => cleanNullableBranchPhone(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_PHONE_LENGTH)
  phone?: string | null;

  @ApiPropertyOptional({ example: 'bandra@smartgym.example', maxLength: 254 })
  @Transform(({ value }) => cleanNullableBranchEmail(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_EMAIL_LENGTH)
  email?: string | null;

  @ApiPropertyOptional({ maxLength: 300 })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_ADDRESS_LENGTH)
  address?: string | null;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_CITY_LENGTH)
  city?: string | null;

  @ApiPropertyOptional({ maxLength: 120 })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_STATE_LENGTH)
  state?: string | null;

  @ApiPropertyOptional({ example: '06:00' })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @Matches(BRANCH_TIME_24H_PATTERN, { message: 'openingTime must use 24-hour HH:MM format.' })
  openingTime?: string | null;

  @ApiPropertyOptional({ example: '22:00' })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @Matches(BRANCH_TIME_24H_PATTERN, { message: 'closingTime must use 24-hour HH:MM format.' })
  closingTime?: string | null;

  @ApiPropertyOptional({ example: 150, minimum: 0, maximum: 100000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(BRANCH_DIRECTORY_LIMITS.MAX_CAPACITY_LIMIT)
  maxCapacity?: number | null;

  @ApiPropertyOptional({ example: 'Asia/Kolkata', default: 'Asia/Kolkata' })
  @Transform(({ value }) => cleanBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_TIMEZONE_LENGTH)
  timezone?: string;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @Transform(({ value }) => cleanBranchUpper(value))
  @IsOptional()
  @IsString()
  @Matches(BRANCH_CURRENCY_CODE_PATTERN, { message: 'currency must be a 3-letter ISO-4217 uppercase code.' })
  currency?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
