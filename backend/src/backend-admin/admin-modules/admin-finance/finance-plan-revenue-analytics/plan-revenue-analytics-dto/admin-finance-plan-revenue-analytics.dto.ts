// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/plans/fetchPlanRevenue (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  PLAN_REVENUE_DEFAULTS,
  PLAN_REVENUE_PERIODS,
  PLAN_REVENUE_SORT_DIRS,
  PLAN_REVENUE_SORT_KEYS,
  type PlanRevenuePeriod,
  type PlanRevenueSortDir,
  type PlanRevenueSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-constants/admin-finance-plan-revenue-analytics.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class PlanRevenueQueryDto {
  @ApiPropertyOptional({ enum: PLAN_REVENUE_PERIODS, default: 'THIS_MONTH' })
  @IsOptional() @Transform(trimStr) @IsIn(PLAN_REVENUE_PERIODS)
  period?: PlanRevenuePeriod;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(80)
  search?: string;

  @ApiPropertyOptional({ enum: PLAN_REVENUE_SORT_KEYS, default: 'totalRevenue' })
  @IsOptional() @Transform(trimStr) @IsIn(PLAN_REVENUE_SORT_KEYS)
  sortKey?: PlanRevenueSortKey;

  @ApiPropertyOptional({ enum: PLAN_REVENUE_SORT_DIRS, default: 'desc' })
  @IsOptional() @Transform(trimStr) @IsIn(PLAN_REVENUE_SORT_DIRS)
  sortDir?: PlanRevenueSortDir;

  @ApiPropertyOptional({ default: PLAN_REVENUE_DEFAULTS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: PLAN_REVENUE_DEFAULTS.DEFAULT_LIMIT, minimum: 1, maximum: PLAN_REVENUE_DEFAULTS.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(PLAN_REVENUE_DEFAULTS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
