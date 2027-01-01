// RESPONSIBILITY: Validates create/update plan DTO payloads with integer minor units (Rules 37, 46, 95, 109).
// FLOW: POST/PATCH /api/v1/manager/plans* -> Global ValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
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

import {
  MEMBERSHIP_LIMITS,
  MEMBERSHIP_PATTERNS,
  MembershipPlanTier,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

const sanitizeFeatures = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value)
    ? value
        .map((v) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').trim() : v))
        .filter((v) => typeof v !== 'string' || v.length > 0)
    : value;

const upperText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Request payload for POST /api/v1/manager/plans (integer minor units). */
export class CreateManagerPlanDto {
  @ApiProperty({ example: 'Gold Monthly' })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(MEMBERSHIP_LIMITS.MIN_NAME_LENGTH)
  @MaxLength(MEMBERSHIP_LIMITS.MAX_NAME_LENGTH)
  name!: string;

  @ApiProperty({ enum: MembershipPlanTier, example: MembershipPlanTier.GOLD })
  @Transform(upperText)
  @IsEnum(MembershipPlanTier)
  tier!: MembershipPlanTier;

  @ApiProperty({ example: 300000, description: '1-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price1Month!: number;

  @ApiProperty({ example: 800000, description: '3-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price3Month!: number;

  @ApiProperty({ example: 1500000, description: '6-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price6Month!: number;

  @ApiProperty({ example: 2800000, description: '12-month price in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price12Month!: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  priceCustom?: number;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  joiningFee?: number;

  @ApiPropertyOptional({ example: 18, description: 'Tax percentage 0..100 (stored as integer tax_rate_bps).' })
  @IsOptional() @IsNumber() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_TAX_RATE_PCT)
  taxRate?: number;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PT_SESSIONS)
  ptSessionsIncluded?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional() @IsBoolean()
  freezeAllowed?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @Transform(sanitizeFeatures)
  @IsOptional() @IsArray() @ArrayMaxSize(MEMBERSHIP_LIMITS.MAX_FEATURES_COUNT)
  @IsString({ each: true }) @MaxLength(MEMBERSHIP_LIMITS.MAX_FEATURE_LENGTH, { each: true })
  features?: string[];

  @ApiProperty({ default: true })
  @IsBoolean()
  isActive!: boolean;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @Transform(upperText)
  @IsOptional() @Matches(MEMBERSHIP_PATTERNS.ISO_CURRENCY)
  currency?: string;
}

/** Request payload for PATCH /api/v1/manager/plans/:id. */
export class UpdateManagerPlanDto {
  @ApiPropertyOptional() @Transform(sanitizeText) @IsOptional() @IsString()
  @MinLength(MEMBERSHIP_LIMITS.MIN_NAME_LENGTH) @MaxLength(MEMBERSHIP_LIMITS.MAX_NAME_LENGTH)
  name?: string;

  @ApiPropertyOptional({ enum: MembershipPlanTier })
  @Transform(upperText) @IsOptional() @IsEnum(MembershipPlanTier)
  tier?: MembershipPlanTier;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price1Month?: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price3Month?: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price6Month?: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  price12Month?: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  priceCustom?: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PRICE_MINOR)
  joiningFee?: number;

  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_TAX_RATE_PCT)
  taxRate?: number;

  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(MEMBERSHIP_LIMITS.MAX_PT_SESSIONS)
  ptSessionsIncluded?: number;

  @ApiPropertyOptional() @IsOptional() @IsBoolean()
  freezeAllowed?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @Transform(sanitizeFeatures)
  @IsOptional() @IsArray() @ArrayMaxSize(MEMBERSHIP_LIMITS.MAX_FEATURES_COUNT)
  @IsString({ each: true }) @MaxLength(MEMBERSHIP_LIMITS.MAX_FEATURE_LENGTH, { each: true })
  features?: string[];

  @ApiPropertyOptional() @IsOptional() @IsBoolean()
  isActive?: boolean;
}
