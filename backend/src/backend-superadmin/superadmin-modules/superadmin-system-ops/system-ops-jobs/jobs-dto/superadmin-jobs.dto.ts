// RESPONSIBILITY: Validated query and bulk-action DTOs for system-ops-jobs (Rules 48, 75, 116).
// FLOW: Controllers -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Query/Orchestrator services.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { JOBS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import { BackgroundJobFilterStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.enums';

/** Query parameters accepted by GET /api/v1/superadmin/system-ops/jobs. */
export class SuperadminJobsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: BackgroundJobFilterStatus,
    description: 'Optional status filter mapped onto events_outbox status.',
  })
  @IsOptional()
  @IsEnum(BackgroundJobFilterStatus)
  status?: BackgroundJobFilterStatus;

  @ApiPropertyOptional({
    description: 'Optional lowercase event-name domain queue filter (e.g. superadmin, auth).',
    maxLength: JOBS_LIMITS.MAX_QUEUE_LENGTH,
  })
  @IsOptional()
  @IsString()
  @MaxLength(JOBS_LIMITS.MAX_QUEUE_LENGTH)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  queue?: string;
}

/** Mutation payload accepted by POST /bulk-retry and POST /bulk-delete. */
export class SuperadminJobsBulkIdsDto {
  @ApiProperty({
    description: 'Target background job (events_outbox) UUIDs.',
    type: [String],
    minItems: 1,
    maxItems: JOBS_LIMITS.MAX_BULK_IDS,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(JOBS_LIMITS.MAX_BULK_IDS)
  @IsUUID('all', { each: true })
  ids!: string[];
}
