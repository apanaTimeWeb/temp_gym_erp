// RESPONSIBILITY: Validates query-string pagination, filters, sorting, and format params for grievance GET routes (Rules 37, 94, 117).
// FLOW: GET /api/v1/manager/grievance* -> Global ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  GrievanceCategoryFilter,
  GrievanceDateFilter,
  GRIEVANCE_LIMITS,
  GRIEVANCE_PATTERNS,
  GrievanceStatusFilter,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';

const trimOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.replace(/<[^>]*>/g, '').trim();
  return trimmed.length === 0 ? undefined : trimmed;
};

/** Common format query DTO supporting ?format=json|rag on detail endpoints. */
export class ManagerGrievanceFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query parameters for GET /api/v1/manager/grievance/stats. */
export class ManagerGrievanceStatsQueryDto extends ManagerGrievanceFormatQueryDto {
  @ApiPropertyOptional({ enum: GrievanceDateFilter, default: GrievanceDateFilter.ALL })
  @IsOptional()
  @IsEnum(GrievanceDateFilter)
  date?: GrievanceDateFilter;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(GRIEVANCE_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(GRIEVANCE_PATTERNS.ISO_DATE)
  endDate?: string;
}

/** Query parameters for GET /api/v1/manager/grievance list endpoint. */
export class ManagerGrievanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by member name, subject, or issue text.' })
  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MaxLength(GRIEVANCE_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: GrievanceStatusFilter, default: GrievanceStatusFilter.ALL })
  @IsOptional()
  @IsEnum(GrievanceStatusFilter)
  status?: GrievanceStatusFilter;

  @ApiPropertyOptional({ enum: GrievanceCategoryFilter, default: GrievanceCategoryFilter.ALL })
  @IsOptional()
  @IsEnum(GrievanceCategoryFilter)
  category?: GrievanceCategoryFilter;

  @ApiPropertyOptional({ enum: GrievanceDateFilter, default: GrievanceDateFilter.ALL })
  @IsOptional()
  @IsEnum(GrievanceDateFilter)
  date?: GrievanceDateFilter;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(GRIEVANCE_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(GRIEVANCE_PATTERNS.ISO_DATE)
  endDate?: string;

  @ApiPropertyOptional({
    enum: ['loggedAt', 'createdAt', 'updatedAt', 'memberName', 'status', 'category', 'resolvedAt'],
    default: 'loggedAt',
  })
  @IsOptional()
  @IsIn(['loggedAt', 'createdAt', 'updatedAt', 'memberName', 'status', 'category', 'resolvedAt'])
  sortBy?: 'loggedAt' | 'createdAt' | 'updatedAt' | 'memberName' | 'status' | 'category' | 'resolvedAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
