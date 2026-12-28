// RESPONSIBILITY: Validates query params for GET /api/v1/manager/reports/summary (?range, ?startDate, ?endDate, ?format=rag).
// FLOW: HTTP query -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, Matches } from 'class-validator';

import {
  REPORTS_RANGE_PRESETS,
  type ReportsRangePreset,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-constants/manager-reports-overview.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const emptyToUndef = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

/** Summary query DTO supporting tenant-TZ presets, custom bounds, and RAG projection. */
export class ReportsSummaryQueryDto {
  @ApiPropertyOptional({ enum: REPORTS_RANGE_PRESETS, default: 'this_month' })
  @Transform(emptyToUndef)
  @IsOptional()
  @IsIn(REPORTS_RANGE_PRESETS)
  range?: ReportsRangePreset = 'this_month';

  @ApiPropertyOptional({ example: '2026-12-01' })
  @Transform(emptyToUndef)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @Transform(emptyToUndef)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
