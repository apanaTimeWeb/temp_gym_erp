// RESPONSIBILITY: Validated query DTOs for billing-coupons-management GET endpoints (Rules 12, 46, 94, 95).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  COUPON_SORT_COLUMN_MAP,
  COUPONS_LIMITS,
  COUPONS_PATTERNS,
  CouponDateRangeFilter,
  CouponStatusFilter,
  type CouponSortDirection,
  type CouponSortKey,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';

const SORT_KEYS = Object.keys(COUPON_SORT_COLUMN_MAP) as CouponSortKey[];

function trimOptional({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Query DTO for `GET /api/v1/admin/coupons`. */
export class AdminCouponsListQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: COUPONS_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(COUPONS_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: COUPONS_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(COUPONS_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ maxLength: COUPONS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOptional) @IsString() @MaxLength(COUPONS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: CouponStatusFilter })
  @IsOptional() @IsEnum(CouponStatusFilter)
  status?: CouponStatusFilter;

  @ApiPropertyOptional({ enum: CouponDateRangeFilter })
  @IsOptional() @IsEnum(CouponDateRangeFilter)
  dateRange?: CouponDateRangeFilter;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional() @Transform(trimOptional) @IsString() @Matches(COUPONS_PATTERNS.CIVIL_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional() @Transform(trimOptional) @IsString() @Matches(COUPONS_PATTERNS.CIVIL_DATE)
  endDate?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'createdAt' })
  @IsOptional() @IsIn(SORT_KEYS)
  sortKey?: CouponSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: CouponSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/coupons/kpis` and `/branch-references`. */
export class AdminCouponsFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
