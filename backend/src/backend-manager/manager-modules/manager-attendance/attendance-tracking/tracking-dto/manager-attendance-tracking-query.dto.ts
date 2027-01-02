// RESPONSIBILITY: Validated query DTOs for attendance list, stats, history & subject lookups (Rules 10, 12, 94, 117).
// FLOW: HTTP query -> GlobalValidationPipe -> QueryDTO -> QueryController -> QueryService.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  ATTENDANCE_LIMITS,
  ATTENDANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';
import {
  normalizeUpperOptional,
  trimStr,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-domain/manager-attendance-tracking.domain';

const ALLOWED_RANGES = ['today', 'yesterday', 'this_week', 'this_month', 'last_month', 'last_3_months', 'this_year', 'custom'] as const;

export class ManagerAttendanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: ATTENDANCE_LIMITS.DEFAULT_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  override limit: number = ATTENDANCE_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional() @IsOptional() @Transform(trimStr) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ example: '2026-12-26' }) @IsOptional() @Transform(trimStr) @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  date?: string;

  @ApiPropertyOptional({ example: '2026-12-01' }) @IsOptional() @Transform(trimStr) @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' }) @IsOptional() @Transform(trimStr) @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  endDate?: string;

  @ApiPropertyOptional({ example: '2026-12' }) @IsOptional() @Transform(trimStr) @Matches(ATTENDANCE_PATTERNS.MONTH_KEY)
  month?: string;

  @ApiPropertyOptional({ enum: ALLOWED_RANGES }) @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim().toLowerCase() : value)) @IsIn(ALLOWED_RANGES)
  range?: string;

  @ApiPropertyOptional({ enum: ['PRESENT', 'ABSENT', 'LATE', 'LEAVE', 'ON_LEAVE', 'HALF_DAY'] })
  @IsOptional() @Transform(normalizeUpperOptional) @IsIn(['PRESENT', 'ABSENT', 'LATE', 'LEAVE', 'ON_LEAVE', 'HALF_DAY'])
  status?: string;

  @ApiPropertyOptional({ enum: ['MEMBER', 'STAFF'] })
  @IsOptional() @Transform(normalizeUpperOptional) @IsIn(['MEMBER', 'STAFF'])
  type?: 'MEMBER' | 'STAFF';
}

export class ManagerAttendanceStatsQueryDto {
  @ApiPropertyOptional({ enum: ALLOWED_RANGES, default: 'today' })
  @IsOptional() @Transform(({ value }: { value: unknown }) => (typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim().toLowerCase() : value)) @IsIn(ALLOWED_RANGES)
  range?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerAttendanceHistoryQueryDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID()
  userId!: string;

  @ApiProperty({ enum: ['MEMBER', 'STAFF'] }) @Transform(normalizeUpperOptional) @IsIn(['MEMBER', 'STAFF'])
  type!: 'MEMBER' | 'STAFF';

  @ApiPropertyOptional({ example: '2026-12' }) @IsOptional() @Transform(trimStr) @Matches(ATTENDANCE_PATTERNS.MONTH_KEY)
  month?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' }) @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerAttendanceLookupQueryDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trimStr) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ description: 'Member/staff status filter (empty/ALL = unfiltered).' })
  @IsOptional() @Transform(normalizeUpperOptional) @IsString() @MaxLength(24)
  status?: string;

  @ApiPropertyOptional({ default: ATTENDANCE_LIMITS.MAX_LOOKUP_LIMIT, minimum: 1, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit?: number;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' }) @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
