// RESPONSIBILITY: Validated write DTOs for creating and updating coupons (Rules 12, 46, 95, 109).
// FLOW: POST/PATCH /api/v1/admin/coupons -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  COUPONS_LIMITS,
  COUPONS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import { CouponDiscountType } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';

function trimVal({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Payload for `POST /api/v1/admin/coupons`. */
export class CreateCouponDto {
  @ApiProperty({ minLength: COUPONS_LIMITS.MIN_CODE_LENGTH, maxLength: COUPONS_LIMITS.MAX_CODE_LENGTH })
  @Transform(trimVal) @IsString() @MinLength(COUPONS_LIMITS.MIN_CODE_LENGTH) @MaxLength(COUPONS_LIMITS.MAX_CODE_LENGTH)
  code!: string;

  @ApiProperty({ minLength: COUPONS_LIMITS.MIN_DESCRIPTION_LENGTH, maxLength: COUPONS_LIMITS.MAX_DESCRIPTION_LENGTH })
  @Transform(trimVal) @IsString() @MinLength(COUPONS_LIMITS.MIN_DESCRIPTION_LENGTH) @MaxLength(COUPONS_LIMITS.MAX_DESCRIPTION_LENGTH)
  description!: string;

  @ApiProperty({ enum: CouponDiscountType })
  @IsEnum(CouponDiscountType)
  type!: CouponDiscountType;

  @ApiProperty({ description: 'FLAT: integer minor units; PERCENT: integer 1..100.' })
  @IsInt() @Min(1) @Max(COUPONS_LIMITS.MAX_AMOUNT_MINOR)
  value!: number;

  @ApiProperty({ description: 'Minimum order amount in integer minor units (Rule 109).' })
  @IsInt() @Min(0) @Max(COUPONS_LIMITS.MAX_AMOUNT_MINOR)
  minOrderAmount!: number;

  @ApiProperty({ description: 'Max discount cap in integer minor units (0 = uncapped).' })
  @IsInt() @Min(0) @Max(COUPONS_LIMITS.MAX_AMOUNT_MINOR)
  maxDiscount!: number;

  @ApiPropertyOptional({ example: 'INR', description: 'ISO-4217 uppercase 3-letter code.' })
  @IsOptional() @Transform(trimVal) @IsString() @Matches(COUPONS_PATTERNS.ISO_4217)
  currency?: string;

  @ApiProperty({ minimum: 1, maximum: COUPONS_LIMITS.MAX_USAGE_LIMIT })
  @IsInt() @Min(1) @Max(COUPONS_LIMITS.MAX_USAGE_LIMIT)
  usageLimit!: number;

  @ApiProperty({ type: [String], description: '["all"] or unique branch UUIDs.' })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(COUPONS_LIMITS.MAX_ASSIGNED_BRANCHES)
  @IsString({ each: true }) @MaxLength(64, { each: true })
  assignedGyms!: string[];

  @ApiProperty({ example: '2026-01-01' })
  @Transform(trimVal) @IsString() @Matches(COUPONS_PATTERNS.CIVIL_DATE)
  validFrom!: string;

  @ApiProperty({ example: '2026-12-31' })
  @Transform(trimVal) @IsString() @Matches(COUPONS_PATTERNS.CIVIL_DATE)
  validUntil!: string;
}

/** Payload for `PATCH /api/v1/admin/coupons/:id` (cannot alter status or reactivate disabled coupons). */
export class UpdateCouponDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @MinLength(COUPONS_LIMITS.MIN_CODE_LENGTH) @MaxLength(COUPONS_LIMITS.MAX_CODE_LENGTH) code?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @MinLength(COUPONS_LIMITS.MIN_DESCRIPTION_LENGTH) @MaxLength(COUPONS_LIMITS.MAX_DESCRIPTION_LENGTH) description?: string;
  @ApiPropertyOptional({ enum: CouponDiscountType }) @IsOptional() @IsEnum(CouponDiscountType) type?: CouponDiscountType;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(COUPONS_LIMITS.MAX_AMOUNT_MINOR) value?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(COUPONS_LIMITS.MAX_AMOUNT_MINOR) minOrderAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(COUPONS_LIMITS.MAX_AMOUNT_MINOR) maxDiscount?: number;
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @Matches(COUPONS_PATTERNS.ISO_4217) currency?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(COUPONS_LIMITS.MAX_USAGE_LIMIT) usageLimit?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(COUPONS_LIMITS.MAX_ASSIGNED_BRANCHES) @IsString({ each: true }) @MaxLength(64, { each: true }) assignedGyms?: string[];
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @Matches(COUPONS_PATTERNS.CIVIL_DATE) validFrom?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(trimVal) @IsString() @Matches(COUPONS_PATTERNS.CIVIL_DATE) validUntil?: string;
}
