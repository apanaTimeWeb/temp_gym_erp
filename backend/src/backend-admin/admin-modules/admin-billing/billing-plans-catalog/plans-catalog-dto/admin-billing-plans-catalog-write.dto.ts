// RESPONSIBILITY: Validated command DTOs for createPlan, updatePlan, and deletePlan (Rules 12, 46, 95, 109).
// FLOW: POST/DELETE RPC endpoints -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  PLANS_LIMITS,
  PLANS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import { MembershipPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';

function trimVal({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Payload for `POST /api/v1/admin/plans/createPlan`. All 4 duration prices required (zero silent defaults — Rule 109). */
export class CreatePlanDto {
  @ApiPropertyOptional({ maxLength: PLANS_LIMITS.MAX_CODE_LENGTH })
  @IsOptional() @Transform(trimVal) @IsString() @MaxLength(PLANS_LIMITS.MAX_CODE_LENGTH)
  code?: string;

  @ApiProperty({ minLength: 2, maxLength: PLANS_LIMITS.MAX_NAME_LENGTH })
  @Transform(trimVal) @IsString() @MinLength(2) @MaxLength(PLANS_LIMITS.MAX_NAME_LENGTH)
  name!: string;

  @ApiPropertyOptional({ maxLength: PLANS_LIMITS.MAX_DESCRIPTION_LENGTH })
  @IsOptional() @Transform(trimVal) @IsString() @MaxLength(PLANS_LIMITS.MAX_DESCRIPTION_LENGTH)
  description?: string;

  @ApiProperty({ enum: MembershipPlanTier })
  @IsEnum(MembershipPlanTier)
  tier!: MembershipPlanTier;

  @ApiPropertyOptional({ example: 'INR', description: 'ISO-4217 uppercase 3-letter code.' })
  @IsOptional() @Transform(trimVal) @IsString() @Matches(PLANS_PATTERNS.ISO_4217)
  currency?: string;

  @ApiProperty({ description: '1-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR)
  price1Month!: number;

  @ApiProperty({ description: '3-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR)
  price3Month!: number;

  @ApiProperty({ description: '6-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR)
  price6Month!: number;

  @ApiProperty({ description: '12-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR)
  price12Month!: number;

  @ApiPropertyOptional({ description: 'Optional custom price in integer minor units.' })
  @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR)
  priceCustom?: number;

  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(PLANS_LIMITS.MAX_FEATURES)
  @IsString({ each: true }) @MaxLength(PLANS_LIMITS.MAX_FEATURE_LENGTH, { each: true })
  features!: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional() @IsBoolean()
  freezeAllowed?: boolean;

  @ApiPropertyOptional({ description: 'One-time joining fee in integer minor units.' })
  @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR)
  joiningFee?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: PLANS_LIMITS.MAX_PT_SESSIONS })
  @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PT_SESSIONS)
  ptSessionsIncluded?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: PLANS_LIMITS.MAX_TAX_BPS, description: 'Tax rate in basis points (18% = 1800).' })
  @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_TAX_BPS)
  taxRateBps?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, description: 'Legacy tax rate percent alias converted to integer BPS.' })
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(100)
  taxRate?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: PLANS_LIMITS.MAX_DURATION_DAYS })
  @IsOptional() @IsInt() @Min(1) @Max(PLANS_LIMITS.MAX_DURATION_DAYS)
  durationDays?: number;
}

/** Payload for `POST /api/v1/admin/plans/updatePlan` (RPC body contains `id`). */
export class UpdatePlanDto {
  @ApiProperty({ description: 'Membership plan UUID scoped to caller gym.' })
  @IsUUID()
  id!: string;

  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @MaxLength(PLANS_LIMITS.MAX_CODE_LENGTH) code?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @MinLength(2) @MaxLength(PLANS_LIMITS.MAX_NAME_LENGTH) name?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @MaxLength(PLANS_LIMITS.MAX_DESCRIPTION_LENGTH) description?: string;
  @ApiPropertyOptional({ enum: MembershipPlanTier }) @IsOptional() @IsEnum(MembershipPlanTier) tier?: MembershipPlanTier;
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @Matches(PLANS_PATTERNS.ISO_4217) currency?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR) price1Month?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR) price3Month?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR) price6Month?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR) price12Month?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR) priceCustom?: number | null;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(PLANS_LIMITS.MAX_FEATURES) @IsString({ each: true }) @MaxLength(PLANS_LIMITS.MAX_FEATURE_LENGTH, { each: true }) features?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() freezeAllowed?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PRICE_MINOR) joiningFee?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_PT_SESSIONS) ptSessionsIncluded?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(PLANS_LIMITS.MAX_TAX_BPS) taxRateBps?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(100) taxRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(PLANS_LIMITS.MAX_DURATION_DAYS) durationDays?: number;
}

/** Payload for `DELETE /api/v1/admin/plans/deletePlan` (RPC body contains `id`). */
export class DeletePlanDto {
  @ApiProperty({ description: 'Membership plan UUID scoped to caller gym.' })
  @IsUUID()
  id!: string;
}

/** Payload for `PATCH /api/v1/admin/plans/change-requests/:id`. */
export class DecideAdminChangeRequestDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsString()
  @IsIn(['APPROVED', 'REJECTED'])
  status!: 'APPROVED' | 'REJECTED';
}
