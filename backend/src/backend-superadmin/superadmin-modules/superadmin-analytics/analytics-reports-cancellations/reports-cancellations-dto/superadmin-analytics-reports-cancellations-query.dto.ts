// RESPONSIBILITY: Validates GET /api/v1/superadmin/reports/cancellations query parameters (Rules 3, 28, 37, 116).
// FLOW: HTTP query string -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import {
  CANCELLATION_DATE_PRESETS,
  type CancellationDatePreset,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-constants/superadmin-analytics-reports-cancellations.constants';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Query DTO matching frontend superadminReportsCancellationsApi parameters 1:1. */
export class SuperadminCancellationsQueryDto {
  @ApiPropertyOptional({ enum: CANCELLATION_DATE_PRESETS, default: 'THIS_MONTH' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(CANCELLATION_DATE_PRESETS)
  preset?: CancellationDatePreset = 'THIS_MONTH';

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

  @ApiPropertyOptional({ description: 'Case-insensitive search by gym, owner, plan, or reason' })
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
