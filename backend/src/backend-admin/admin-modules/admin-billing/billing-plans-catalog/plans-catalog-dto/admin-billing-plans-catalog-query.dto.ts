// RESPONSIBILITY: Validated query DTOs for billing-plans-catalog GET endpoints (Rules 12, 46, 94, 95).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  PLAN_SORT_COLUMN_MAP,
  PLANS_LIMITS,
  PlanTierFilter,
  type PlanSortDirection,
  type PlanSortKey,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';

const SORT_KEYS = Object.keys(PLAN_SORT_COLUMN_MAP) as PlanSortKey[];

function trimOptional({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function parseOptionalBool({ value }: { value: unknown }): unknown {
  if (value === undefined || value === '' || value === 'all') return undefined;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return value;
}

/** Query DTO for `GET /api/v1/admin/plans/fetchAllPlans`. */
export class AdminPlansListQueryDto {
  @ApiPropertyOptional({ maxLength: PLANS_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional()
  @Transform(trimOptional)
  @IsString()
  @MaxLength(PLANS_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: PlanTierFilter })
  @IsOptional()
  @IsEnum(PlanTierFilter)
  tier?: PlanTierFilter;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(parseOptionalBool)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'createdAt' })
  @IsOptional()
  @IsIn(SORT_KEYS)
  sortKey?: PlanSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDir?: PlanSortDirection;

  @ApiPropertyOptional({ minimum: 1, maximum: PLANS_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PLANS_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: PLANS_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PLANS_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/plans/:id`. */
export class AdminPlansDetailQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
