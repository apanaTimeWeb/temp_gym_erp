// RESPONSIBILITY: Validated query and trigger DTOs for system-ops-migrations (Rules 48, 75, 116).
// FLOW: Controllers -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Query/Orchestrator services.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  MIGRATION_TARGET_VERSION_PATTERN,
  MIGRATIONS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.constants';
import { MigrationFilterStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';

/** Query parameters accepted by GET /api/v1/superadmin/system-ops/migrations. */
export class SuperadminMigrationsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: MigrationFilterStatus,
    description: 'Optional status filter mapped onto plat_mig_run_status_enum.',
  })
  @IsOptional()
  @IsEnum(MigrationFilterStatus)
  status?: MigrationFilterStatus;
}

/** Body payload accepted by POST /api/v1/superadmin/system-ops/migrations/trigger. */
export class SuperadminTriggerMigrationDto {
  @ApiProperty({
    description: 'Target schema version matching /^v?\\d+(?:\\.\\d+){1,2}$/ (max 32 chars).',
    example: 'v1.6.0',
    maxLength: MIGRATIONS_LIMITS.MAX_VERSION_LENGTH,
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(MIGRATIONS_LIMITS.MAX_VERSION_LENGTH)
  @Matches(MIGRATION_TARGET_VERSION_PATTERN, {
    message: 'targetVersion must match format v1.6.0 or 2026.10.1.',
  })
  targetVersion!: string;
}
