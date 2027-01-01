// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for all attendance-dashboard endpoints (Rules 12, 35, 82A, 95, 116).
// FLOW: Controllers declare @ApiResponse({ type }) -> strictly typed OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  StaffAttendanceRole,
  StaffAttendanceShift,
  StaffAttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import {
  AttendanceCheckInMethod,
  AttendanceSessionType,
  AttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';

import type {
  AttendanceBranchRefWire,
  AttendanceSummaryWire,
  AttendanceTrendPointWire,
  MemberAttendanceWire,
  StaffAttendanceWire,
  StaffOptionWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';

export class MemberAttendanceResponseDto implements MemberAttendanceWire {
  @ApiProperty() id!: string;
  @ApiProperty() memberId!: string;
  @ApiProperty() memberName!: string;
  @ApiProperty({ example: '••••••3210' }) memberPhone!: string;
  @ApiProperty() branchId!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty({ nullable: true }) checkInTime!: string | null;
  @ApiProperty({ nullable: true }) checkOutTime!: string | null;
  @ApiProperty({ example: '2026-12-23' }) date!: string;
  @ApiProperty({ enum: AttendanceStatus }) status!: AttendanceStatus;
  @ApiProperty() planName!: string;
  @ApiPropertyOptional() trainerId?: string;
  @ApiPropertyOptional() trainerName?: string;
  @ApiPropertyOptional({ enum: AttendanceSessionType }) sessionType?: AttendanceSessionType;
  @ApiPropertyOptional({ enum: AttendanceCheckInMethod }) checkInMethod?: AttendanceCheckInMethod;
}

export class AttendanceSummaryResponseDto implements AttendanceSummaryWire {
  @ApiProperty() todayTotal!: number;
  @ApiProperty() todayPresent!: number;
  @ApiProperty() todayLate!: number;
  @ApiProperty() weeklyAverage!: number;
  @ApiProperty({ example: '18:00' }) peakHour!: string;
  @ApiProperty() trendVsLastWeek!: number;
  @ApiProperty() uniqueMembersThisMonth!: number;
}

export class AttendanceTrendPointResponseDto implements AttendanceTrendPointWire {
  @ApiProperty({ example: '2026-12-23' }) date!: string;
  @ApiProperty() count!: number;
}

export class AttendanceBranchRefResponseDto implements AttendanceBranchRefWire {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

export class StaffAttendanceResponseDto implements StaffAttendanceWire {
  @ApiProperty() id!: string;
  @ApiProperty() staffId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: StaffAttendanceRole }) role!: StaffAttendanceRole;
  @ApiProperty() branchName!: string;
  @ApiProperty({ enum: StaffAttendanceShift }) shift!: StaffAttendanceShift;
  @ApiProperty() checkInTime!: string;
  @ApiProperty({ nullable: true }) checkOutTime!: string | null;
  @ApiProperty() duration!: string;
  @ApiProperty({ enum: StaffAttendanceStatus }) status!: StaffAttendanceStatus;
  @ApiProperty({ example: '2026-12-23' }) date!: string;
  @ApiProperty({ nullable: true }) adminNotes!: string | null;
}

export class StaffOptionResponseDto implements StaffOptionWire {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: StaffAttendanceRole }) role!: StaffAttendanceRole;
  @ApiProperty() branchName!: string;
  @ApiProperty({ enum: StaffAttendanceShift }) shift!: StaffAttendanceShift;
}
