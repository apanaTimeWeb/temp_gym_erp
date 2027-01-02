// RESPONSIBILITY: Validated command DTO for manual attendance check-in/marking (Rules 10, 46, 95).
// FLOW: POST /api/v1/manager/attendance -> GlobalValidationPipe -> MarkAttendanceDto -> CommandController -> Orchestrator.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import {
  ATTENDANCE_LIMITS,
  ATTENDANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';
import {
  normalizeUpperOptional,
  trimStr,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-domain/manager-attendance-tracking.domain';

export class MarkAttendanceDto {
  @ApiProperty({ enum: ['MEMBER', 'STAFF'] })
  @Transform(normalizeUpperOptional) @IsIn(['MEMBER', 'STAFF'])
  type!: 'MEMBER' | 'STAFF';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  staffId?: string;

  @ApiProperty({ example: '2026-12-26' })
  @Transform(trimStr) @Matches(ATTENDANCE_PATTERNS.CIVIL_DATE)
  date!: string;

  @ApiPropertyOptional({ example: '09:15', description: 'ISO-8601 timestamp or HH:mm local clock time.' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(40)
  checkIn?: string;

  @ApiPropertyOptional({ enum: ['PRESENT', 'ABSENT', 'LATE', 'LEAVE', 'ON_LEAVE', 'HALF_DAY'], default: 'PRESENT' })
  @IsOptional() @Transform(normalizeUpperOptional) @IsIn(['PRESENT', 'ABSENT', 'LATE', 'LEAVE', 'ON_LEAVE', 'HALF_DAY'])
  status?: string;

  @ApiPropertyOptional({ enum: ['General', 'PT', 'Class', 'GENERAL', 'CLASS'] })
  @IsOptional() @Transform(normalizeUpperOptional) @IsIn(['GENERAL', 'PT', 'CLASS'])
  sessionType?: string;

  @ApiPropertyOptional({ enum: ['QR', 'Manual', 'Biometric', 'MANUAL', 'BIOMETRIC'], default: 'MANUAL' })
  @IsOptional() @Transform(normalizeUpperOptional) @IsIn(['QR', 'MANUAL', 'BIOMETRIC'])
  checkInMethod?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  trainerId?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_NOTES_LEN)
  notes?: string;
}

/** Validated DTO for correcting an existing attendance record (status, check-in/out times, notes). */
export class UpdateAttendanceDto {
  @ApiPropertyOptional({ enum: ['PRESENT', 'ABSENT', 'LATE', 'LEAVE', 'ON_LEAVE'] })
  @IsOptional() @Transform(normalizeUpperOptional) @IsIn(['PRESENT', 'ABSENT', 'LATE', 'LEAVE', 'ON_LEAVE'])
  status?: string;

  @ApiPropertyOptional({ example: '09:15', description: 'ISO-8601 timestamp or HH:mm local clock time.' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(40)
  checkIn?: string;

  @ApiPropertyOptional({ example: '17:30', description: 'ISO-8601 timestamp or HH:mm local clock time.' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(40)
  checkOut?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(ATTENDANCE_LIMITS.MAX_NOTES_LEN)
  notes?: string;
}
