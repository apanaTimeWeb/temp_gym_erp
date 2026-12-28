// RESPONSIBILITY: Validated command DTOs for trainer self check-in, manual attendance create, and self check-out (Rules 10, 46).
// FLOW: HTTP Body -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import {
  TRAINER_ATTENDANCE_MAX_NOTES_LEN,
  TRAINER_ATTENDANCE_SUBJECT_TYPES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

import type { TrainerAttendanceSubjectType } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

/** Dual-intent create DTO matching FE self check-in and manual member/staff attendance forms. */
export class CreateTrainerAttendanceDto {
  @ApiPropertyOptional({ enum: TRAINER_ATTENDANCE_SUBJECT_TYPES })
  @IsOptional()
  @IsIn(TRAINER_ATTENDANCE_SUBJECT_TYPES)
  type?: TrainerAttendanceSubjectType;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  memberId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  staffId?: string;

  @ApiPropertyOptional({ example: '2026-12-28' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  date?: string;

  @ApiPropertyOptional({ example: '2026-12-28T06:30:00Z' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  checkIn?: string;

  @ApiPropertyOptional({ example: '2026-12-28T08:00:00Z' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  checkOut?: string;

  @ApiPropertyOptional({ maxLength: TRAINER_ATTENDANCE_MAX_NOTES_LEN })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(TRAINER_ATTENDANCE_MAX_NOTES_LEN)
  notes?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isSelfCheckIn?: boolean;
}

/** Check-out payload DTO for POST /trainer/trainer_attendance/checkout/:staffId. */
export class CheckOutTrainerAttendanceDto {
  @ApiPropertyOptional({ example: '2026-12-28T17:00:00Z' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  checkOutTime?: string;
}
