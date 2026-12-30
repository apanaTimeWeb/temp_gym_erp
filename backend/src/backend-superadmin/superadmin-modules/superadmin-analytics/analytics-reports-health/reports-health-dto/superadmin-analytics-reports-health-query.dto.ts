// RESPONSIBILITY: Validates GET /api/v1/superadmin/reports/health query parameters (Rules 3, 28, 37, 116).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import {
  HEALTH_DATE_PRESETS,
  type HealthDatePreset,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-constants/superadmin-analytics-reports-health.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO matching frontend useSuperadminAnalyticsReportsHealthPage parameters 1:1. */
export class SuperadminHealthReportQueryDto {
  @ApiPropertyOptional({ enum: HEALTH_DATE_PRESETS, default: 'THIS_MONTH' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(HEALTH_DATE_PRESETS)
  preset?: HealthDatePreset = 'THIS_MONTH';

  @ApiPropertyOptional({ description: 'Inclusive start date YYYY-MM-DD', example: '2026-12-01' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive end date YYYY-MM-DD', example: '2026-12-23' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ description: 'Case-insensitive search by gym name or plan' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({
    description: 'Optional plan filter (ALL, ENTERPRISE, PRO, STARTER, BASIC, or plan name)',
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  plan?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
