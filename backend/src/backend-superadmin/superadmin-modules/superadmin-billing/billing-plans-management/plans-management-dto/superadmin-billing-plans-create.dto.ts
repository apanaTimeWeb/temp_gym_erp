// RESPONSIBILITY: Validates POST /plans body matching FE CreatePlanPayloadSchema 1:1 (Rules 10, 46, 122).
// FLOW: HTTP Body (minor units from FE modal) -> GlobalValidationPipe -> Orchestrator -> WriteRepository.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { SUPERADMIN_PLANS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';

const ISO_CURRENCY_REGEX = /^[A-Z]{3}$/;

export function sanitizePlanText(value: unknown): unknown {
  return typeof value === 'string' ? sanitizePlainText(value) : value;
}

export function sanitizePlanFeatures(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((item) => (typeof item === 'string' ? sanitizePlainText(item) : item));
}

/** Request body DTO for creating a SaaS subscription plan (monetary values in integer minor units). */
export class SuperadminPlanCreateDto {
  @ApiProperty({ example: 'Pro Plan', maxLength: 100 })
  @Transform(({ value }) => sanitizePlanText(value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 1999900 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  priceMonthly!: number;

  @ApiProperty({ example: 19999000 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  priceAnnual!: number;

  @ApiProperty({ example: 499900 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  setupFee!: number;

  @ApiProperty({ example: 'INR' })
  @Transform(({ value }) => {
    const cleaned = sanitizePlanText(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsString()
  @Matches(ISO_CURRENCY_REGEX, { message: 'currency must be a 3-letter uppercase ISO-4217 code.' })
  currency!: string;

  @ApiProperty({ example: 800 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  maxMembers!: number;

  @ApiProperty({ example: 30 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  maxStaff!: number;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  maxBranches?: number;

  @ApiPropertyOptional({ example: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  dbLimitGb?: number;

  @ApiPropertyOptional({ example: 75 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  binaryLimitGb?: number;

  @ApiProperty({ example: ['Core App', 'Reports'] })
  @Transform(({ value }) => sanitizePlanFeatures(value))
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SUPERADMIN_PLANS_LIMITS.MAX_FEATURES)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  features!: string[];

  @ApiProperty({ example: true })
  @IsBoolean()
  isPublic!: boolean;

  @ApiProperty({ example: 14 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  trialDays!: number;
}
