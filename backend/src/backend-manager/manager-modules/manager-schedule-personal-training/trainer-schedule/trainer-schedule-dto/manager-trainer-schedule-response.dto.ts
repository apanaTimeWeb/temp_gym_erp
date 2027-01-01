// RESPONSIBILITY: Swagger/OpenAPI response DTOs for trainer-schedule wire contracts (Rules 82A, 116).
// FLOW: Controllers declare @ApiResponse types for generated OpenAPI specs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  SHIFT_DAYS,
  SHIFT_STATUS_WIRE_VALUES,
  type ShiftDayWire,
  type ShiftStatusWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';

export class TrainerShiftResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) trainerId!: string;
  @ApiProperty() trainerName!: string;
  @ApiProperty() trainerRole!: string;
  @ApiProperty({ enum: SHIFT_DAYS }) day!: ShiftDayWire;
  @ApiProperty({ example: '06:00' }) startTime!: string;
  @ApiProperty({ example: '14:00' }) endTime!: string;
  @ApiProperty({ enum: SHIFT_STATUS_WIRE_VALUES }) status!: ShiftStatusWire;
  @ApiPropertyOptional() notes?: string;
  @ApiPropertyOptional() location?: string;
  @ApiPropertyOptional({ format: 'uuid' }) substituteTrainerId?: string;
}

export class TrainerScheduleSummaryResponseDto {
  @ApiProperty({ format: 'uuid' }) trainerId!: string;
  @ApiProperty() trainerName!: string;
  @ApiProperty() trainerRole!: string;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ type: [TrainerShiftResponseDto] }) shifts!: TrainerShiftResponseDto[];
  @ApiProperty() totalShiftsPerWeek!: number;
  @ApiProperty() totalHoursPerWeek!: number;
}

export class ScheduleKpisResponseDto {
  @ApiProperty() totalTrainers!: number;
  @ApiProperty() trainersOnDutyToday!: number;
  @ApiProperty() trainersOnLeaveToday!: number;
  @ApiProperty() totalShiftsThisWeek!: number;
  @ApiProperty() totalClassesThisWeek!: number;
  @ApiProperty() avgOccupancyRate!: number;
  @ApiProperty() totalEnrolledMembers!: number;
}

export class ScheduleOverviewResponseDto {
  @ApiProperty({ type: [TrainerScheduleSummaryResponseDto] }) trainers!: TrainerScheduleSummaryResponseDto[];
  @ApiProperty({ type: ScheduleKpisResponseDto }) kpis!: ScheduleKpisResponseDto;
}

export class ShiftDeleteResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
}
