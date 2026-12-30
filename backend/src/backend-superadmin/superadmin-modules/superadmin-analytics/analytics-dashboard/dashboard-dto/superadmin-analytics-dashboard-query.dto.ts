// RESPONSIBILITY: Validates GET /api/v1/superadmin/analytics query parameters (Rules 3, 28, 37, 116).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

import {
  ANALYTICS_TIME_RANGES,
  type AnalyticsTimeRange,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-constants/superadmin-analytics-dashboard.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO matching frontend analyticsApi.fetchRevenueMetrics parameters 1:1. */
export class SuperadminAnalyticsQueryDto {
  @ApiPropertyOptional({ enum: ANALYTICS_TIME_RANGES, default: 'this_month' })
  @Transform(trimString)
  @IsOptional()
  @IsIn(ANALYTICS_TIME_RANGES)
  timeRange?: AnalyticsTimeRange = 'this_month';

  @ApiPropertyOptional({
    description: 'Custom inclusive start date YYYY-MM-DD',
    example: '2026-01-01',
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'customStart must be YYYY-MM-DD' })
  customStart?: string;

  @ApiPropertyOptional({
    description: 'Custom inclusive end date YYYY-MM-DD',
    example: '2026-03-31',
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'customEnd must be YYYY-MM-DD' })
  customEnd?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @Transform(trimString)
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag' = 'json';
}
