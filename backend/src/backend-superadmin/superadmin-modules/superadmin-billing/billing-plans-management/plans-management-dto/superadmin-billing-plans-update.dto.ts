// RESPONSIBILITY: Validates PATCH /plans/:id partial body matching FE UpdatePlanPayloadSchema 1:1 (Rules 10, 46, 122).
// FLOW: HTTP Body (minor units from FE modal) -> GlobalValidationPipe -> Orchestrator -> WriteRepository.

import { ApiPropertyOptional } from '@nestjs/swagger';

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

import { SUPERADMIN_PLANS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import {
  sanitizePlanFeatures,
  sanitizePlanText,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-create.dto';

const ISO_CURRENCY_REGEX = /^[A-Z]{3}$/;

/** Partial update DTO for PATCH /plans/:id (integer minor units). */
export class SuperadminPlanUpdateDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => sanitizePlanText(value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  priceMonthly?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  priceAnnual?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  setupFee?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = sanitizePlanText(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsString()
  @Matches(ISO_CURRENCY_REGEX, { message: 'currency must be a 3-letter uppercase ISO-4217 code.' })
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  maxMembers?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  maxStaff?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  maxBranches?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  dbLimitGb?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  binaryLimitGb?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => sanitizePlanFeatures(value))
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SUPERADMIN_PLANS_LIMITS.MAX_FEATURES)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  features?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  trialDays?: number;
}
