// RESPONSIBILITY: Validates branch metadata updates and status transitions (Rules 26, 46, 72, 75, 95).
// FLOW: CommandController -> ValidationPipe -> OrchestratorService.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  BRANCH_DIRECTORY_LIMITS,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  BRANCH_CODE_PATTERN,
  BRANCH_TIME_24H_PATTERN,
  cleanBranchText,
  cleanBranchUpper,
  cleanNullableBranchEmail,
  cleanNullableBranchPhone,
  cleanNullableBranchText,
  cleanNullableBranchUpper,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-create.dto';

/** Request DTO for editing mutable branch metadata (`PATCH /api/v1/admin/branches/:branchId`). */
export class UpdateBranchDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @Transform(({ value }) => cleanBranchText(value))
  @IsOptional()
  @IsString()
  @MinLength(BRANCH_DIRECTORY_LIMITS.MIN_BRANCH_NAME_LENGTH)
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_BRANCH_NAME_LENGTH)
  name?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 32 })
  @Transform(({ value }) => cleanBranchUpper(value))
  @IsOptional()
  @IsString()
  @MinLength(BRANCH_DIRECTORY_LIMITS.MIN_BRANCH_CODE_LENGTH)
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_BRANCH_CODE_LENGTH)
  @Matches(BRANCH_CODE_PATTERN, {
    message: 'code must start with a letter or number and contain only A-Z, 0-9, hyphens, or underscores.',
  })
  code?: string;

  @ApiPropertyOptional({ maxLength: 20, nullable: true })
  @Transform(({ value }) => cleanNullableBranchUpper(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_GST_LENGTH)
  gstNumber?: string | null;

  @ApiPropertyOptional({ maxLength: 20, nullable: true })
  @Transform(({ value }) => cleanNullableBranchPhone(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_PHONE_LENGTH)
  phone?: string | null;

  @ApiPropertyOptional({ maxLength: 254, nullable: true })
  @Transform(({ value }) => cleanNullableBranchEmail(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_EMAIL_LENGTH)
  email?: string | null;

  @ApiPropertyOptional({ maxLength: 300, nullable: true })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_ADDRESS_LENGTH)
  address?: string | null;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_CITY_LENGTH)
  city?: string | null;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_STATE_LENGTH)
  state?: string | null;

  @ApiPropertyOptional({ example: '06:00', nullable: true })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @Matches(BRANCH_TIME_24H_PATTERN, { message: 'openingTime must use 24-hour HH:MM format.' })
  openingTime?: string | null;

  @ApiPropertyOptional({ example: '22:00', nullable: true })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @Matches(BRANCH_TIME_24H_PATTERN, { message: 'closingTime must use 24-hour HH:MM format.' })
  closingTime?: string | null;

  @ApiPropertyOptional({ minimum: 0, maximum: 100000, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(BRANCH_DIRECTORY_LIMITS.MAX_CAPACITY_LIMIT)
  maxCapacity?: number | null;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @Transform(({ value }) => cleanBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_TIMEZONE_LENGTH)
  timezone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

/** Request DTO for activating or deactivating a branch (`PATCH /api/v1/admin/branches/:branchId/status`). */
export class UpdateBranchStatusDto {
  @ApiProperty({ enum: BranchStatus, example: BranchStatus.INACTIVE })
  @IsEnum(BranchStatus)
  status!: BranchStatus;

  @ApiPropertyOptional({ maxLength: 300 })
  @Transform(({ value }) => cleanNullableBranchText(value))
  @IsOptional()
  @IsString()
  @MaxLength(BRANCH_DIRECTORY_LIMITS.MAX_REASON_LENGTH)
  reason?: string | null;
}
