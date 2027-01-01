// RESPONSIBILITY: Strict validated query DTOs for all 4 sales-overview GET endpoints (Rules 10, 67, 82A).
// FLOW: Global ValidationPipe(transform, whitelist, forbidNonWhitelisted) -> Controller -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_SALES_OVERVIEW_LIMITS,
  SALES_MEMBERSHIP_FILTER_INPUTS,
  SALES_RANGE_PRESETS,
  type SalesMembershipFilterInput,
  type SalesRangePreset,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Optional date-range query parameters shared by overview, membership-report, and all-memberships. */
export class SalesDateRangeQueryDto {
  @ApiPropertyOptional({ enum: SALES_RANGE_PRESETS })
  @IsOptional()
  @IsIn(SALES_RANGE_PRESETS)
  range?: SalesRangePreset;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @IsString()
  @Matches(ISO_DATE_RE)
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for GET /api/v1/manager/sales/membership-report. */
export class SalesMembershipReportQueryDto extends SalesDateRangeQueryDto {
  @ApiPropertyOptional({ maxLength: MANAGER_SALES_OVERVIEW_LIMITS.MAX_SEARCH_LEN })
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SALES_OVERVIEW_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ default: MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_LIMIT, maximum: MANAGER_SALES_OVERVIEW_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_SALES_OVERVIEW_LIMITS.MAX_LIMIT)
  limit?: number;
}

/** Query DTO for GET /api/v1/manager/sales/pending-payments. */
export class SalesPendingPaymentsQueryDto {
  @ApiPropertyOptional({ maxLength: MANAGER_SALES_OVERVIEW_LIMITS.MAX_SEARCH_LEN })
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_SALES_OVERVIEW_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ default: MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_LIMIT, maximum: MANAGER_SALES_OVERVIEW_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_SALES_OVERVIEW_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for GET /api/v1/manager/sales/all-memberships. */
export class SalesAllMembershipsQueryDto extends SalesMembershipReportQueryDto {
  @ApiPropertyOptional({ enum: SALES_MEMBERSHIP_FILTER_INPUTS })
  @IsOptional()
  @IsIn(SALES_MEMBERSHIP_FILTER_INPUTS)
  membershipFilter?: SalesMembershipFilterInput;
}
