// RESPONSIBILITY: Validated query DTOs for all 6 attendance-dashboard GET endpoints (Rules 12, 46, 94, 95, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  ATTENDANCE_LIMITS,
  ATTENDANCE_PATTERNS,
  AttendanceDateRangeFilter,
  MemberAttendanceStatusFilter,
  StaffRoleFilter,
  StaffStatusFilter,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class AttendanceFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class AttendanceWindowQueryDto extends AttendanceFormatQueryDto {
  @ApiPropertyOptional({ description: 'Branch UUID scoped to authenticated gym.' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ enum: AttendanceDateRangeFilter, default: AttendanceDateRangeFilter.TODAY })
  @IsOptional() @IsEnum(AttendanceDateRangeFilter)
  dateRange?: AttendanceDateRangeFilter;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional() @Transform(trimOpt) @IsString() @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-23' })
  @IsOptional() @Transform(trimOpt) @IsString() @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  endDate?: string;
}

export class MemberAttendanceListQueryDto extends AttendanceWindowQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: ATTENDANCE_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(ATTENDANCE_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: ATTENDANCE_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(ATTENDANCE_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ maxLength: ATTENDANCE_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: MemberAttendanceStatusFilter, default: MemberAttendanceStatusFilter.ALL })
  @IsOptional() @IsEnum(MemberAttendanceStatusFilter)
  status?: MemberAttendanceStatusFilter;
}

export class StaffAttendanceListQueryDto extends AttendanceFormatQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: ATTENDANCE_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(ATTENDANCE_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: ATTENDANCE_LIMITS.MAX_LIMIT, default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(ATTENDANCE_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ maxLength: ATTENDANCE_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: StaffRoleFilter, default: StaffRoleFilter.ALL })
  @IsOptional() @IsEnum(StaffRoleFilter)
  role?: StaffRoleFilter;

  @ApiPropertyOptional({ maxLength: ATTENDANCE_LIMITS.MAX_NAME_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_NAME_LENGTH)
  branchName?: string;

  @ApiPropertyOptional({ enum: StaffStatusFilter, default: StaffStatusFilter.ALL })
  @IsOptional() @IsEnum(StaffStatusFilter)
  status?: StaffStatusFilter;

  @ApiPropertyOptional({ example: '2026-12-23' })
  @IsOptional() @Transform(trimOpt) @IsString() @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  date?: string;
}
