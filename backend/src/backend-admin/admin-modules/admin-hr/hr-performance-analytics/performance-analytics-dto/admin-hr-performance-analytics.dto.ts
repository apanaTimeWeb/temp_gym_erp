// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/hr/performance (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';

import {
  HR_PERF_DEFAULTS,
  HR_PERF_PERIODS,
  HR_PERF_SORT_DIRS,
  HR_PERF_SORT_KEYS,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';

import type {
  HrPerfPeriod,
  HrPerfSortDir,
  HrPerfSortKey,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class HrPerformanceQueryDto {
  @ApiPropertyOptional({ enum: HR_PERF_PERIODS, default: HR_PERF_DEFAULTS.DEFAULT_PERIOD })
  @IsOptional()
  @Transform(trimStr)
  @IsIn(HR_PERF_PERIODS)
  period?: HrPerfPeriod;

  @ApiPropertyOptional({ description: "Branch UUIDv4 or 'all' for all gym branches" })
  @IsOptional()
  @Transform(trimStr)
  @ValidateIf((o: HrPerformanceQueryDto) => Boolean(o.branchId) && o.branchId !== HR_PERF_DEFAULTS.ALL_BRANCHES_TOKEN)
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: HR_PERF_SORT_KEYS, default: HR_PERF_DEFAULTS.DEFAULT_SORT_KEY })
  @IsOptional()
  @Transform(trimStr)
  @IsIn(HR_PERF_SORT_KEYS)
  sortKey?: HrPerfSortKey;

  @ApiPropertyOptional({ enum: HR_PERF_SORT_DIRS, default: HR_PERF_DEFAULTS.DEFAULT_SORT_DIR })
  @IsOptional()
  @Transform(trimStr)
  @IsIn(HR_PERF_SORT_DIRS)
  sortDir?: HrPerfSortDir;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
