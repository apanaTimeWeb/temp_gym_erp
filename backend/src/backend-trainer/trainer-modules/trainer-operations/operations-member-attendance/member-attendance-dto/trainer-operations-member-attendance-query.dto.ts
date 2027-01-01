// RESPONSIBILITY: Validated query DTOs for member attendance list, stats, and lookup endpoints (Rules 10, 94, 117).
// FLOW: HTTP Query Params -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  MEMBER_ATTENDANCE_DATE_FILTERS,
  MEMBER_ATTENDANCE_MAX_SEARCH_LEN,
  MEMBER_ATTENDANCE_SORT_DIRECTIONS,
  MEMBER_ATTENDANCE_SORT_FIELDS,
  MEMBER_ATTENDANCE_WIRE_SESSION_TYPES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

import type {
  MemberAttendanceDateFilter,
  MemberAttendanceSortDirection,
  MemberAttendanceSortField,
  MemberAttendanceWireSessionType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

/** Paginated list query DTO extending central PaginationQueryDto (Rule 94). */
export class MemberAttendanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ maxLength: MEMBER_ATTENDANCE_MAX_SEARCH_LEN })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(MEMBER_ATTENDANCE_MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_DATE_FILTERS, default: 'ALL_TIME' })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_DATE_FILTERS)
  date?: MemberAttendanceDateFilter;

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_WIRE_SESSION_TYPES })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_WIRE_SESSION_TYPES)
  sessionType?: MemberAttendanceWireSessionType;

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_SORT_FIELDS, default: 'date' })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_SORT_FIELDS)
  sortBy?: MemberAttendanceSortField;

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_SORT_DIRECTIONS, default: 'desc' })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_SORT_DIRECTIONS)
  sortDirection?: MemberAttendanceSortDirection;
}

/** Stats query DTO accepting both FE ?date= and ?range= params plus ?format=rag (Rule 117). */
export class MemberAttendanceStatsQueryDto {
  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_DATE_FILTERS, default: 'TODAY' })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_DATE_FILTERS)
  date?: MemberAttendanceDateFilter;

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_DATE_FILTERS })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_DATE_FILTERS)
  range?: MemberAttendanceDateFilter;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}

/** Format-only query DTO for lookup endpoints supporting ?format=rag. */
export class MemberAttendanceFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}
