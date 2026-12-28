// RESPONSIBILITY: Query & command DTOs for PT assignments endpoints (Rules 10, 12, 67, 117).
// FLOW: Global ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> Controllers -> Services.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  PT_ASSIGNMENT_LIMITS,
  PT_ASSIGNMENT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import { PtAssignmentStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Filterable list query DTO extending shared PaginationQueryDto (`?format=json|rag`). */
export class ManagerPtAssignmentsListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by member name, trainer name, or package name.' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(PT_ASSIGNMENT_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: PtAssignmentStatus, description: 'Optional status filter (`ALL` = unfiltered).' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim().toUpperCase() === 'ALL'
      ? undefined
      : typeof value === 'string'
        ? value.trim().toUpperCase()
        : value,
  )
  @IsEnum(PtAssignmentStatus)
  status?: PtAssignmentStatus;

  @ApiPropertyOptional({ format: 'uuid', description: 'Optional trainer staff UUID filter.' })
  @IsOptional()
  @IsUUID()
  trainerId?: string;
}

/** Optional format-only query DTO for KPIs, workload, packages & detail endpoints. */
export class ManagerPtFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Command DTO matching FE `CreatePtAssignmentPayload` (price/sessions/endDate derived server-side). */
export class CreatePtAssignmentDto {
  @ApiProperty({ format: 'uuid' })
  @Transform(trimStr)
  @IsUUID()
  memberId!: string;

  @ApiProperty({ format: 'uuid' })
  @Transform(trimStr)
  @IsUUID()
  trainerId!: string;

  @ApiProperty({ format: 'uuid' })
  @Transform(trimStr)
  @IsUUID()
  packageId!: string;

  @ApiProperty({ example: '2026-12-26', description: 'Start date in YYYY-MM-DD format.' })
  @Transform(trimStr)
  @IsString()
  @Matches(PT_ASSIGNMENT_PATTERNS.ISO_DATE, { message: 'startDate must be YYYY-MM-DD' })
  startDate!: string;
}
