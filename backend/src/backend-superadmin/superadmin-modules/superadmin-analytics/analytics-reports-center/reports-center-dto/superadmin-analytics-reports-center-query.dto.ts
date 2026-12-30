// RESPONSIBILITY: Validates GET /api/v1/superadmin/reports/revenue query parameters (Rules 3, 28, 37, 116).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

import {
  REPORT_DATE_PRESETS,
  type ReportDatePreset,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-constants/superadmin-analytics-reports-center.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO matching frontend useSuperadminAnalyticsReportsCenterPage revenueParams 1:1. */
export class SuperadminReportsRevenueQueryDto {
  @ApiPropertyOptional({ enum: REPORT_DATE_PRESETS, default: 'THIS_MONTH' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(REPORT_DATE_PRESETS)
  preset?: ReportDatePreset = 'THIS_MONTH';

  @ApiPropertyOptional({ description: 'Inclusive start date YYYY-MM-DD', example: '2026-01-01' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'Inclusive end date YYYY-MM-DD', example: '2026-12-31' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate must be YYYY-MM-DD' })
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
