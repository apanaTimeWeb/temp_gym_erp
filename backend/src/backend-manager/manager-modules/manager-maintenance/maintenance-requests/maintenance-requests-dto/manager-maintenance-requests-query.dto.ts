// RESPONSIBILITY: Validates query-string pagination, filters, sorting, and format params for maintenance GET routes (Rules 37, 94, 117).
// FLOW: GET /api/v1/manager/maintenance* -> Global ValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  MAINTENANCE_LIMITS,
  MAINTENANCE_PATTERNS,
  MaintenancePriorityFilter,
  MaintenanceStatusFilter,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';

const trimOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.replace(/<[^>]*>/g, '').trim();
  return trimmed.length === 0 ? undefined : trimmed;
};

/** Common format query DTO supporting ?format=json|rag on detail endpoints. */
export class ManagerMaintenanceFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query parameters for GET /api/v1/manager/maintenance/stats. */
export class ManagerMaintenanceStatsQueryDto extends ManagerMaintenanceFormatQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(MAINTENANCE_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(MAINTENANCE_PATTERNS.ISO_DATE)
  endDate?: string;
}

/** Query parameters for GET /api/v1/manager/maintenance list endpoint. */
export class ManagerMaintenanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by issue title, equipment name, or vendor.' })
  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MaxLength(MAINTENANCE_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: MaintenanceStatusFilter, default: MaintenanceStatusFilter.ALL })
  @IsOptional()
  @IsEnum(MaintenanceStatusFilter)
  status?: MaintenanceStatusFilter;

  @ApiPropertyOptional({ enum: MaintenancePriorityFilter, default: MaintenancePriorityFilter.ALL })
  @IsOptional()
  @IsEnum(MaintenancePriorityFilter)
  priority?: MaintenancePriorityFilter;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(MAINTENANCE_PATTERNS.ISO_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(MAINTENANCE_PATTERNS.ISO_DATE)
  endDate?: string;

  @ApiPropertyOptional({
    enum: ['reportedAt', 'createdAt', 'updatedAt', 'equipment', 'priority', 'status', 'estimatedCostMinor', 'resolvedAt'],
    default: 'reportedAt',
  })
  @IsOptional()
  @IsIn(['reportedAt', 'createdAt', 'updatedAt', 'equipment', 'priority', 'status', 'estimatedCostMinor', 'resolvedAt'])
  sortBy?: 'reportedAt' | 'createdAt' | 'updatedAt' | 'equipment' | 'priority' | 'status' | 'estimatedCostMinor' | 'resolvedAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
