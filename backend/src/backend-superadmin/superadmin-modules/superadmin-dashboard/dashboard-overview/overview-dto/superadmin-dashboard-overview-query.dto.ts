// RESPONSIBILITY: Validates GET /api/v1/superadmin/dashboard query params including format=rag (Rules 10, 46, 116, 117).
// FLOW: HTTP Query -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

import {
  DASHBOARD_TIME_RANGES,
  type DashboardTimeRange,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimOptional = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

/** Query DTO matching FE superadminDashboardApi.fetchDashboard parameters 1:1. */
export class SuperadminDashboardOverviewQueryDto {
  @ApiPropertyOptional({ enum: DASHBOARD_TIME_RANGES, default: 'this_month' })
  @Transform(trimOptional)
  @IsOptional()
  @IsIn(DASHBOARD_TIME_RANGES)
  range?: DashboardTimeRange = 'this_month';

  @ApiPropertyOptional({ description: 'Inclusive custom start date (YYYY-MM-DD)' })
  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive custom end date (YYYY-MM-DD)' })
  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @Transform(trimOptional)
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
