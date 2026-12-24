// RESPONSIBILITY: Validated query DTOs for GET /api/v1/admin/gym-health-alerts and /summary (Rules 12, 46, 94, 117).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { HEALTH_ALERTS_PAGINATION } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class ListHealthAlertsQueryDto {
  @ApiPropertyOptional({ example: 'CRITICAL', description: 'ALL | CRITICAL | WARNING | INFO' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(16)
  severity?: string;

  @ApiPropertyOptional({ maxLength: HEALTH_ALERTS_PAGINATION.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(HEALTH_ALERTS_PAGINATION.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ description: 'Optional branch UUID or ALL' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(40)
  branchId?: string;

  @ApiPropertyOptional({ default: HEALTH_ALERTS_PAGINATION.DEFAULT_PAGE })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = HEALTH_ALERTS_PAGINATION.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: HEALTH_ALERTS_PAGINATION.DEFAULT_LIMIT, maximum: HEALTH_ALERTS_PAGINATION.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(HEALTH_ALERTS_PAGINATION.MAX_LIMIT)
  limit?: number = HEALTH_ALERTS_PAGINATION.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class HealthAlertsSummaryQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID or ALL' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(40)
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
