// RESPONSIBILITY: OpenAPI response DTO schemas for operations-member-attendance endpoints (Rules 82A, 116).
// FLOW: @ApiResponse decorators on QueryController & CommandController -> Swagger/MCP schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MEMBER_ATTENDANCE_WIRE_SESSION_TYPES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

import type { MemberAttendanceWireSessionType } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

export class MemberAttendancePersonResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  phone?: string;
}

export class MemberAttendanceRecordResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['MEMBER'] })
  type!: 'MEMBER';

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

  @ApiPropertyOptional({ enum: MEMBER_ATTENDANCE_WIRE_SESSION_TYPES })
  sessionType?: MemberAttendanceWireSessionType;

  @ApiProperty({ format: 'uuid' })
  memberId!: string;

  @ApiPropertyOptional({ type: MemberAttendancePersonResponseDto })
  member?: MemberAttendancePersonResponseDto;
}

export class MemberAttendanceListResponseDto {
  @ApiProperty({ type: [MemberAttendanceRecordResponseDto] })
  attendance!: MemberAttendanceRecordResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

export class MemberAttendanceStatsResponseDto {
  @ApiProperty()
  totalCheckIns!: number;

  @ApiProperty()
  memberCheckIns!: number;

  @ApiProperty()
  staffCheckIns!: number;
}

export class MemberAttendanceBasicResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  phone?: string;
}
