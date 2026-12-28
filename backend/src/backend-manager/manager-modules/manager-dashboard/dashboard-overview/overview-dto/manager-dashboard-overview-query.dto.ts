// RESPONSIBILITY: Validates query parameters for GET /api/v1/manager/dashboard/stats (Rules 12, 37, 71, 117).
// FLOW: GET /api/v1/manager/dashboard/stats -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  DASHBOARD_OVERVIEW_LIMITS,
  DASHBOARD_OVERVIEW_RANGE_VALUES,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';
import { normalizeOptionalText } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';

import type { DashboardDateRangePreset } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

const CIVIL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Query DTO supporting date presets, custom bounds, recent-members table filters, and ?format=rag. */
export class DashboardOverviewStatsQueryDto {
  @ApiPropertyOptional({ enum: DASHBOARD_OVERVIEW_RANGE_VALUES, default: 'this_month' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : 'this_month',
  )
  @IsOptional()
  @IsIn(DASHBOARD_OVERVIEW_RANGE_VALUES)
  range?: DashboardDateRangePreset = 'this_month';

  @ApiPropertyOptional({ example: '2026-12-01' })
  @Transform(({ value }: { value: unknown }) => normalizeOptionalText(value))
  @IsOptional()
  @IsString()
  @Matches(CIVIL_DATE_REGEX)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-26' })
  @Transform(({ value }: { value: unknown }) => normalizeOptionalText(value))
  @IsOptional()
  @IsString()
  @Matches(CIVIL_DATE_REGEX)
  endDate?: string;

  @ApiPropertyOptional({ maxLength: DASHBOARD_OVERVIEW_LIMITS.MAX_SEARCH_LENGTH })
  @Transform(({ value }: { value: unknown }) => normalizeOptionalText(value))
  @IsOptional()
  @IsString()
  @MaxLength(DASHBOARD_OVERVIEW_LIMITS.MAX_SEARCH_LENGTH)
  recentMembersSearch?: string;

  @ApiPropertyOptional({ default: DASHBOARD_OVERVIEW_LIMITS.DEFAULT_RECENT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  recentMembersPage?: number = DASHBOARD_OVERVIEW_LIMITS.DEFAULT_RECENT_PAGE;

  @ApiPropertyOptional({ default: DASHBOARD_OVERVIEW_LIMITS.DEFAULT_RECENT_LIMIT, maximum: DASHBOARD_OVERVIEW_LIMITS.MAX_RECENT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(DASHBOARD_OVERVIEW_LIMITS.MAX_RECENT_LIMIT)
  recentMembersLimit?: number = DASHBOARD_OVERVIEW_LIMITS.DEFAULT_RECENT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
