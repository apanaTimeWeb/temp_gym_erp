// RESPONSIBILITY: Validated query DTOs for attendance list, stats, and lookup endpoints (Rules 10, 94, 117).
// FLOW: HTTP Query Params -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  TRAINER_ATTENDANCE_DATE_FILTERS,
  TRAINER_ATTENDANCE_MAX_SEARCH_LEN,
  TRAINER_ATTENDANCE_SORT_DIRECTIONS,
  TRAINER_ATTENDANCE_SORT_FIELDS,
  TRAINER_ATTENDANCE_SUBJECT_TYPES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

import type {
  TrainerAttendanceDateFilter,
  TrainerAttendanceSortDirection,
  TrainerAttendanceSortField,
  TrainerAttendanceSubjectType,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

/** Paginated list filter DTO extending central PaginationQueryDto (Rule 94). */
export class TrainerAttendanceListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TRAINER_ATTENDANCE_SUBJECT_TYPES })
  @IsOptional()
  @IsIn(TRAINER_ATTENDANCE_SUBJECT_TYPES)
  type?: TrainerAttendanceSubjectType;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  staffId?: string;

  @ApiPropertyOptional({ maxLength: TRAINER_ATTENDANCE_MAX_SEARCH_LEN })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(TRAINER_ATTENDANCE_MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: TRAINER_ATTENDANCE_DATE_FILTERS, default: 'ALL_TIME' })
  @IsOptional()
  @IsIn(TRAINER_ATTENDANCE_DATE_FILTERS)
  date?: TrainerAttendanceDateFilter;

  @ApiPropertyOptional({ enum: TRAINER_ATTENDANCE_SORT_FIELDS, default: 'date' })
  @IsOptional()
  @IsIn(TRAINER_ATTENDANCE_SORT_FIELDS)
  sortBy?: TrainerAttendanceSortField;

  @ApiPropertyOptional({ enum: TRAINER_ATTENDANCE_SORT_DIRECTIONS, default: 'desc' })
  @IsOptional()
  @IsIn(TRAINER_ATTENDANCE_SORT_DIRECTIONS)
  sortDirection?: TrainerAttendanceSortDirection;
}

/** Stats range query DTO supporting ?format=rag projection (Rule 117). */
export class TrainerAttendanceStatsQueryDto {
  @ApiPropertyOptional({ enum: TRAINER_ATTENDANCE_DATE_FILTERS, default: 'TODAY' })
  @IsOptional()
  @IsIn(TRAINER_ATTENDANCE_DATE_FILTERS)
  range?: TrainerAttendanceDateFilter;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}

/** Simple format-only query DTO for lookup endpoints supporting ?format=rag. */
export class TrainerAttendanceFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}
