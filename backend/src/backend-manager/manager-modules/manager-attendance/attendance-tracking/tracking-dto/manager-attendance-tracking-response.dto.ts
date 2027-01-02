// RESPONSIBILITY: Swagger OpenAPI response envelope DTOs for attendance-tracking (Rule 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class AttendanceItemDto {
  @ApiProperty() id!: string;
  @ApiPropertyOptional({ format: 'uuid' }) memberId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) staffId?: string;
  @ApiProperty({ example: '2026-12-26' }) date!: string;
  @ApiProperty({ enum: ['MEMBER', 'STAFF'] }) type!: string;
  @ApiProperty({ enum: ['PRESENT', 'LATE', 'LEAVE', 'ABSENT', 'HALF_DAY'] }) status!: string;
  @ApiPropertyOptional() checkIn?: string;
  @ApiPropertyOptional() checkOut?: string;
  @ApiPropertyOptional() sessionType?: string;
  @ApiPropertyOptional() checkInMethod?: string;
  @ApiPropertyOptional() durationMinutes?: number;
}

class AttendanceStatsDto {
  @ApiProperty() totalCheckIns!: number;
  @ApiProperty() memberCheckIns!: number;
  @ApiProperty() staffCheckIns!: number;
}

class MemberSnapshotDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() status!: string;
  @ApiPropertyOptional() planName?: string;
  @ApiPropertyOptional() joinDate?: string;
}

class StaffSnapshotDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() role!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() status!: string;
}

export class AttendanceSingleResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: AttendanceItemDto }) data!: AttendanceItemDto;
  @ApiProperty() requestId!: string;
}

export class AttendanceListResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: () => Object }) data!: { attendances: AttendanceItemDto[]; total: number };
  @ApiProperty() requestId!: string;
}

export class AttendanceStatsResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: AttendanceStatsDto }) data!: AttendanceStatsDto;
  @ApiProperty() requestId!: string;
}

export class AttendanceHistoryResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: [AttendanceItemDto] }) data!: AttendanceItemDto[];
  @ApiProperty() requestId!: string;
}

export class AttendanceMembersResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: () => Object }) data!: { members: MemberSnapshotDto[] };
  @ApiProperty() requestId!: string;
}

export class AttendanceStaffResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: () => Object }) data!: { staff: StaffSnapshotDto[] };
  @ApiProperty() requestId!: string;
}
