// RESPONSIBILITY: Validates query-string pagination, filters, sorting, and format params for plans GET routes (Rules 37, 94, 117).
// FLOW: GET /api/v1/manager/plans* -> Global ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  MembershipPlanTier,
  PlanStatusFilter,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';

const trimOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.replace(/<[^>]*>/g, '').trim();
  return trimmed.length === 0 ? undefined : trimmed;
};

const upperOptional = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim().toUpperCase() : undefined;

const normalizeTierFilter = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  return upper === '' || upper === 'ALL' ? undefined : upper;
};

/** Common format query DTO supporting ?format=json|rag. */
export class ManagerPlansFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query parameters for GET /api/v1/manager/plans list endpoint. */
export class ManagerPlansListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by plan name or tier.' })
  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: MembershipPlanTier })
  @Transform(normalizeTierFilter)
  @IsOptional()
  @IsEnum(MembershipPlanTier)
  tier?: MembershipPlanTier;

  @ApiPropertyOptional({ enum: PlanStatusFilter, default: PlanStatusFilter.ALL })
  @Transform(upperOptional)
  @IsOptional()
  @IsEnum(PlanStatusFilter)
  status?: PlanStatusFilter;

  @ApiPropertyOptional({ enum: ['name', 'tier', 'price1Month', 'createdAt', 'updatedAt'], default: 'name' })
  @IsOptional()
  @IsIn(['name', 'tier', 'price1Month', 'createdAt', 'updatedAt'])
  sortBy?: 'name' | 'tier' | 'price1Month' | 'createdAt' | 'updatedAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
