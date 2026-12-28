// RESPONSIBILITY: OpenAPI response DTO schemas for operations-trainer-attendance endpoints (Rules 82A, 116).
// FLOW: @ApiResponse decorators on QueryController & CommandController -> Swagger/MCP schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TRAINER_ATTENDANCE_SUBJECT_TYPES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

import type { TrainerAttendanceSubjectType } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

export class TrainerAttendancePersonResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  phone?: string;
}

export class TrainerAttendanceRecordResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: TRAINER_ATTENDANCE_SUBJECT_TYPES })
  type!: TrainerAttendanceSubjectType;

  @ApiProperty({ example: '2026-12-28' })
  date!: string;

  @ApiPropertyOptional()
  checkIn?: string;

  @ApiPropertyOptional()
  checkOut?: string;

  @ApiPropertyOptional()
  durationMinutes?: number;

  @ApiPropertyOptional()
  checkInMethod?: string;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  staffId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  memberId?: string;

  @ApiPropertyOptional({ type: TrainerAttendancePersonResponseDto })
  member?: TrainerAttendancePersonResponseDto;

  @ApiPropertyOptional({ type: TrainerAttendancePersonResponseDto })
  staff?: TrainerAttendancePersonResponseDto;
}

export class TrainerAttendanceListResponseDto {
  @ApiProperty({ type: [TrainerAttendanceRecordResponseDto] })
  attendance!: TrainerAttendanceRecordResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

export class TrainerAttendanceStatsResponseDto {
  @ApiProperty()
  totalCheckIns!: number;

  @ApiProperty()
  memberCheckIns!: number;

  @ApiProperty()
  staffCheckIns!: number;
}

export class TrainerAttendanceMemberBasicResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  phone?: string;
}
