// RESPONSIBILITY: Validates GET /api/v1/superadmin/saas-billing/coupons query parameters (Rules 3, 28, 37, 94).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  COUPON_DATE_RANGE_FILTERS,
  COUPON_KPI_FILTERS,
  COUPON_LIMITS,
  COUPON_STATUS_FILTERS,
  type CouponKpiFilter,
  type CouponStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO matching FE useSuperadminBillingCouponsManagement parameters 1:1. */
export class SuperadminCouponsListQueryDto {
  @ApiPropertyOptional({ default: COUPON_LIMITS.DEFAULT_PAGE, minimum: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = COUPON_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: COUPON_LIMITS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(COUPON_LIMITS.MAX_LIMIT)
  limit?: number = COUPON_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Search by coupon code or UUID' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ enum: COUPON_STATUS_FILTERS, default: 'ALL' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(COUPON_STATUS_FILTERS)
  status?: CouponStatusFilter;

  @ApiPropertyOptional({ enum: COUPON_STATUS_FILTERS, description: 'Alias for status' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(COUPON_STATUS_FILTERS)
  statusFilter?: CouponStatusFilter;

  @ApiPropertyOptional({ enum: COUPON_KPI_FILTERS, default: 'ALL' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(COUPON_KPI_FILTERS)
  kpi?: CouponKpiFilter = 'ALL';

  @ApiPropertyOptional({ enum: COUPON_DATE_RANGE_FILTERS })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsIn(COUPON_DATE_RANGE_FILTERS)
  range?: string;

  @ApiPropertyOptional({ description: 'Inclusive expiry filter start YYYY-MM-DD' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive expiry filter end YYYY-MM-DD' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({
    enum: ['json', 'rag'],
    default: 'json',
    description: 'Output projection format (json or rag markdown)',
  })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
