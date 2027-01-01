// RESPONSIBILITY: Validated query & param DTOs for GET /api/v1/admin/audit-logs{,/:id,/kpis,/actors} (Rules 12, 82A).
// FLOW: HTTP Query/Param -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { AUDIT_LOGS_DEFAULTS } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-constants/admin-security-audit-logs-explorer.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class AuditLogsQueryDto {
  @ApiPropertyOptional({ default: AUDIT_LOGS_DEFAULTS.DEFAULT_PAGE, minimum: 1, maximum: AUDIT_LOGS_DEFAULTS.MAX_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(AUDIT_LOGS_DEFAULTS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ default: AUDIT_LOGS_DEFAULTS.DEFAULT_LIMIT, minimum: 1, maximum: AUDIT_LOGS_DEFAULTS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(AUDIT_LOGS_DEFAULTS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ maxLength: AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN)
  actor?: string;

  @ApiPropertyOptional({ maxLength: AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN)
  action?: string;

  @ApiPropertyOptional({ maxLength: AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN)
  entityType?: string;

  @ApiPropertyOptional({ maxLength: AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(AUDIT_LOGS_DEFAULTS.MAX_FILTER_LEN)
  entityId?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AuditLogIdParamDto {
  @IsUUID('4')
  id!: string;
}
