// RESPONSIBILITY: Validates coupon create/update payloads with strict Rule 122 integer minor-unit bounds (Rules 3, 28, 37, 122).
// FLOW: HTTP POST/PATCH -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';

import {
  COUPON_LIMITS,
  COUPON_WIRE_DISCOUNT_TYPES,
  type CouponWireDiscountType,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CODE_PATTERN = /^[A-Z0-9-]{3,20}$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

const trimUpper = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Create coupon DTO matching FE CouponApiPayloadSchema (blank code triggers auto-generation). */
export class SuperadminCouponCreateDto {
  @ApiPropertyOptional({ description: 'Optional 3-20 char uppercase code; blank auto-generates' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? (value.trim() ? value.trim().toUpperCase() : undefined) : value,
  )
  @IsOptional()
  @IsString()
  @Matches(CODE_PATTERN, { message: 'code must be 3-20 uppercase alphanumeric or hyphen chars' })
  code?: string;

  @ApiProperty({ enum: COUPON_WIRE_DISCOUNT_TYPES })
  @Transform(trimUpper)
  @IsIn(COUPON_WIRE_DISCOUNT_TYPES)
  discountType!: CouponWireDiscountType;

  @ApiProperty({ description: 'Integer percent (1-100) or integer minor units for EXACT' })
  @IsInt()
  @Min(1)
  @Max(COUPON_LIMITS.INT4_MAX)
  discountValue!: number;

  @ApiProperty({ description: 'Maximum permitted redemptions', minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(COUPON_LIMITS.INT4_MAX)
  maxUses!: number;

  @ApiProperty({ description: 'Expiry calendar date YYYY-MM-DD', example: '2027-12-31' })
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'expiryDate must be YYYY-MM-DD' })
  expiryDate!: string;

  @ApiPropertyOptional({ description: 'ISO-4217 3-letter currency code', default: 'INR' })
  @Transform(trimUpper)
  @IsOptional()
  @IsString()
  @Length(3, 3)
  @Matches(CURRENCY_PATTERN, { message: 'currency must be a 3-letter uppercase ISO code' })
  currency?: string;
}

/** Partial update DTO matching FE CouponUpdatePayloadSchema. */
export class SuperadminCouponUpdateDto {
  @ApiPropertyOptional()
  @Transform(trimUpper)
  @IsOptional()
  @IsString()
  @Matches(CODE_PATTERN, { message: 'code must be 3-20 uppercase alphanumeric or hyphen chars' })
  code?: string;

  @ApiPropertyOptional({ enum: COUPON_WIRE_DISCOUNT_TYPES })
  @Transform(trimUpper)
  @IsOptional()
  @IsIn(COUPON_WIRE_DISCOUNT_TYPES)
  discountType?: CouponWireDiscountType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(COUPON_LIMITS.INT4_MAX)
  discountValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(COUPON_LIMITS.INT4_MAX)
  maxUses?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'expiryDate must be YYYY-MM-DD' })
  expiryDate?: string;

  @ApiPropertyOptional()
  @Transform(trimUpper)
  @IsOptional()
  @IsString()
  @Length(3, 3)
  @Matches(CURRENCY_PATTERN, { message: 'currency must be a 3-letter uppercase ISO code' })
  currency?: string;
}
