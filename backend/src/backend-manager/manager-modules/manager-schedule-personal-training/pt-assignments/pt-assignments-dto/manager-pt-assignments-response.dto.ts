// RESPONSIBILITY: Swagger/OpenAPI response DTOs for pt-assignments wire contracts (Rules 82A, 109, 116).
// FLOW: Controllers declare @ApiResponse types for generated OpenAPI specs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  PtAssignmentStatus,
  PtPaymentStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';

export class PtPackageResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() sessionCount!: number;
  @ApiProperty() durationDays!: number;
  @ApiProperty({ description: 'Integer minor units.' }) price!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() description!: string;
}

export class PtAssignmentResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) memberId!: string;
  @ApiProperty() memberName!: string;
  @ApiProperty({ format: 'uuid' }) trainerId!: string;
  @ApiProperty() trainerName!: string;
  @ApiProperty({ format: 'uuid' }) packageId!: string;
  @ApiProperty() packageName!: string;
  @ApiProperty() totalSessions!: number;
  @ApiProperty() completedSessions!: number;
  @ApiProperty() sessionsRemaining!: number;
  @ApiProperty({ example: '2026-12-26' }) startDate!: string;
  @ApiProperty({ example: '2027-01-25' }) endDate!: string;
  @ApiPropertyOptional({ example: '2026-12-28' }) nextSessionDate?: string;
  @ApiProperty({ enum: PtPaymentStatus }) paymentStatus!: PtPaymentStatus;
  @ApiProperty() amountPaid!: number;
  @ApiProperty() totalAmount!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: PtAssignmentStatus }) status!: PtAssignmentStatus;
}

export class PtTrainerWorkloadResponseDto {
  @ApiProperty({ format: 'uuid' }) trainerId!: string;
  @ApiProperty() trainerName!: string;
  @ApiProperty() activeClients!: number;
  @ApiProperty() totalSessionsConducted!: number;
  @ApiProperty() rating!: number;
  @ApiProperty({ enum: ['Available', 'Fully Booked'] }) status!: 'Available' | 'Fully Booked';
}

export class PtDashboardKpisResponseDto {
  @ApiProperty() totalActiveAssignments!: number;
  @ApiProperty() sessionsScheduledToday!: number;
  @ApiProperty() packagesExpiringSoon!: number;
  @ApiProperty({ description: 'Integer minor units.' }) monthlyPtRevenue!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
}

export class PtAssignmentsListResponseDto {
  @ApiProperty({ type: [PtAssignmentResponseDto] }) assignments!: PtAssignmentResponseDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
