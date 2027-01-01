// RESPONSIBILITY: Validated query and mutation DTOs for system-ops-backups (Rules 48, 75, 116).
// FLOW: Controllers -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Query/Orchestrator services.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { BACKUPS_DEFAULTS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import { BackupWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';

/** Query parameters accepted by GET /api/v1/superadmin/system-ops/backups. */
export class SuperadminBackupsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description:
      'Case-insensitive wildcard-safe filter matching gym name, database name, or backup ID.',
    maxLength: BACKUPS_DEFAULTS.MAX_SEARCH_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(BACKUPS_DEFAULTS.MAX_SEARCH_LENGTH)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  @ApiPropertyOptional({
    enum: BackupWireStatus,
    description: 'Optional status filter projected onto platform_backups.status.',
  })
  @IsOptional()
  @IsEnum(BackupWireStatus)
  status?: BackupWireStatus;
}

/** Mutation payload accepted by PATCH /api/v1/superadmin/system-ops/backups/schedule. */
export class SuperadminBackupsUpdateScheduleDto {
  @ApiProperty({
    description: 'Five-field numeric cron expression (e.g. "0 2 * * *").',
    example: '0 2 * * *',
  })
  @IsString()
  @MinLength(9)
  @MaxLength(64)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  cronExpression!: string;

  @ApiProperty({
    description: 'Snapshot retention period in whole days (1–365).',
    minimum: BACKUPS_DEFAULTS.MIN_RETENTION_DAYS,
    maximum: BACKUPS_DEFAULTS.MAX_RETENTION_DAYS,
    example: 30,
  })
  @Type(() => Number)
  @IsInt()
  @Min(BACKUPS_DEFAULTS.MIN_RETENTION_DAYS)
  @Max(BACKUPS_DEFAULTS.MAX_RETENTION_DAYS)
  retentionDays!: number;
}

/** Confirmation payload required by POST /api/v1/superadmin/system-ops/backups/:id/restore (BUG-0313). */
export class SuperadminBackupsRestoreDto {
  @ApiProperty({
    description: 'Explicit confirmation phrase ("RESTORE") required before queuing a destructive restore.',
    example: 'RESTORE',
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @IsIn(['RESTORE'])
  confirmationPhrase!: string;
}
