// RESPONSIBILITY: Validated command DTOs for marking member attendance and checking out open records (Rules 10, 46, 95).
// FLOW: HTTP Body -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
  MEMBER_ATTENDANCE_MAX_NOTES_LEN,
  MEMBER_ATTENDANCE_WIRE_SESSION_TYPES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

import type { MemberAttendanceWireSessionType } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

/** Command DTO for POST /api/v1/trainer/trainer_member_attendance (notes capped at DB varchar(300)). */
export class CreateMemberAttendanceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  memberId!: string;

  @ApiProperty({ example: '2026-12-28' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  date!: string;

  @ApiProperty({ example: '2026-12-28T06:30:00Z' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  checkIn!: string;

  @ApiPropertyOptional({ example: '2026-12-28T08:00:00Z' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  checkOut?: string;

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_WIRE_SESSION_TYPES })
  @IsOptional()
  @IsIn(MEMBER_ATTENDANCE_WIRE_SESSION_TYPES)
  sessionType?: MemberAttendanceWireSessionType;

  @ApiPropertyOptional({ maxLength: MEMBER_ATTENDANCE_MAX_NOTES_LEN })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(MEMBER_ATTENDANCE_MAX_NOTES_LEN)
  notes?: string;
}

/** Check-out DTO for POST /api/v1/trainer/trainer_member_attendance/checkout/:id. */
export class CheckOutMemberAttendanceDto {
  @ApiPropertyOptional({ example: '2026-12-28T08:00:00Z' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  checkOutTime?: string;
}
