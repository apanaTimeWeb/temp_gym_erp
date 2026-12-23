// RESPONSIBILITY: Validates query params for GET /superadmin/saas-billing/plans (Rules 10, 46, 94, 117).
// FLOW: HTTP Query -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  PLAN_SORT_FIELDS,
  PLAN_SORT_ORDERS,
  PLAN_STATUS_FILTERS,
  SUPERADMIN_PLANS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';

import type {
  PlanSortField,
  PlanSortOrder,
  PlanStatusFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

function cleanQuery(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const cleaned = sanitizePlainText(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Query DTO for paginated/filterable/sortable SaaS plans catalog. */
export class SuperadminPlansListQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: SUPERADMIN_PLANS_LIMITS.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = SUPERADMIN_PLANS_LIMITS.DEFAULT_PAGE;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: SUPERADMIN_PLANS_LIMITS.MAX_LIMIT,
    default: SUPERADMIN_PLANS_LIMITS.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPERADMIN_PLANS_LIMITS.MAX_LIMIT)
  limit: number = SUPERADMIN_PLANS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: PLAN_STATUS_FILTERS })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toUpperCase() : cleaned;
  })
  @IsIn(PLAN_STATUS_FILTERS)
  status?: PlanStatusFilter;

  @ApiPropertyOptional({ enum: PLAN_SORT_FIELDS, default: 'name' })
  @IsOptional()
  @Transform(({ value }) => cleanQuery(value))
  @IsIn(PLAN_SORT_FIELDS)
  sortBy: PlanSortField = 'name';

  @ApiPropertyOptional({ enum: PLAN_SORT_ORDERS, default: 'asc' })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toLowerCase() : cleaned;
  })
  @IsIn(PLAN_SORT_ORDERS)
  order: PlanSortOrder = 'asc';

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @Transform(({ value }) => {
    const cleaned = cleanQuery(value);
    return typeof cleaned === 'string' ? cleaned.toLowerCase() : cleaned;
  })
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
