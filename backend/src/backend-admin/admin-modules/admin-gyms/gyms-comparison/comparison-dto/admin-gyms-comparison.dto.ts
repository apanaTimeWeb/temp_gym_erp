// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/gyms/comparison (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import {
  GYMS_COMPARISON_DEFAULTS,
  GYMS_COMPARISON_RANGES,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';

import type { GymsComparisonRange } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class GymsComparisonQueryDto {
  @ApiPropertyOptional({ enum: GYMS_COMPARISON_RANGES, default: GYMS_COMPARISON_DEFAULTS.DEFAULT_RANGE })
  @IsOptional()
  @Transform(trimStr)
  @IsIn(GYMS_COMPARISON_RANGES)
  range?: GymsComparisonRange;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  endDate?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
