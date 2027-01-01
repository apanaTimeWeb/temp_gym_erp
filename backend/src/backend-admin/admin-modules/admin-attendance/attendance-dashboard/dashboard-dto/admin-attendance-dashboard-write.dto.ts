// RESPONSIBILITY: Validated write DTOs for creating and updating manual staff attendance punches (Rules 12, 37, 46, 95).
// FLOW: POST/PATCH /api/v1/admin/attendance/staff-records -> ValidationPipe(whitelist, forbidNonWhitelisted) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import {
  ATTENDANCE_LIMITS,
  ATTENDANCE_PATTERNS,
  StaffAttendanceRole,
  StaffAttendanceShift,
  StaffAttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';

function trimVal({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Payload for `POST /api/v1/admin/attendance/staff-records` and `PATCH /api/v1/admin/attendance/staff-records/:id`. */
export class UpsertStaffAttendanceDto {
  @ApiPropertyOptional({ description: 'UUID of staff member owned by caller gym.' })
  @IsOptional() @Transform(trimVal) @IsString() @Matches(ATTENDANCE_PATTERNS.UUID)
  staffId?: string;

  @ApiProperty({ minLength: 2, maxLength: ATTENDANCE_LIMITS.MAX_NAME_LENGTH })
  @Transform(trimVal) @IsString() @MinLength(2) @MaxLength(ATTENDANCE_LIMITS.MAX_NAME_LENGTH)
  name!: string;

  @ApiProperty({ enum: StaffAttendanceRole })
  @IsEnum(StaffAttendanceRole)
  role!: StaffAttendanceRole;

  @ApiProperty({ minLength: 1, maxLength: ATTENDANCE_LIMITS.MAX_NAME_LENGTH })
  @Transform(trimVal) @IsString() @MinLength(1) @MaxLength(ATTENDANCE_LIMITS.MAX_NAME_LENGTH)
  branchName!: string;

  @ApiProperty({ enum: StaffAttendanceShift })
  @IsEnum(StaffAttendanceShift)
  shift!: StaffAttendanceShift;

  @ApiProperty({ example: '2026-12-23' })
  @Transform(trimVal) @IsString() @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  date!: string;

  @ApiProperty({ enum: StaffAttendanceStatus })
  @IsEnum(StaffAttendanceStatus)
  status!: StaffAttendanceStatus;

  @ApiProperty({ example: '06:00 AM', description: 'HH:mm, hh:mm AM/PM, ISO timestamp, or — when ON_LEAVE.' })
  @Transform(trimVal) @IsString() @MaxLength(40)
  checkInTime!: string;

  @ApiPropertyOptional({ nullable: true, example: '03:00 PM' })
  @IsOptional() @Transform(trimVal) @IsString() @MaxLength(40)
  checkOutTime?: string | null;

  @ApiPropertyOptional({ maxLength: ATTENDANCE_LIMITS.MAX_NOTES_LENGTH })
  @IsOptional() @Transform(trimVal) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_NOTES_LENGTH)
  adminNotes?: string;
}
