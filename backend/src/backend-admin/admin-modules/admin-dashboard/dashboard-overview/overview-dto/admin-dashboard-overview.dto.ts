// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/dashboard/fetchDashboardStats (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

import {
  DASHBOARD_RANGES,
  type DashboardRange,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class DashboardStatsQueryDto {
  @ApiPropertyOptional({ enum: DASHBOARD_RANGES, default: 'this_month' })
  @IsOptional() @Transform(trimStr) @IsIn(DASHBOARD_RANGES)
  range?: DashboardRange;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional() @Transform(trimStr) @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional() @Transform(trimStr) @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/)
  endDate?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @Transform(trimStr) @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
