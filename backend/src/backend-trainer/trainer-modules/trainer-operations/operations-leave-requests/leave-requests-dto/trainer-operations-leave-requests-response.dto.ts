// RESPONSIBILITY: OpenAPI response DTO schema for operations-leave-requests endpoints (Rules 82A, 116).
// FLOW: @ApiResponse decorators on QueryController & CommandController -> Swagger/MCP schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  TRAINER_LEAVE_TYPE_VALUES,
  TRAINER_LEAVE_WIRE_STATUS_VALUES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

import type {
  TrainerLeaveTypeValue,
  TrainerLeaveWireStatus,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

export class TrainerLeaveRequestResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  trainerId!: string;

  @ApiProperty({ example: '2026-12-30' })
  startDate!: string;

  @ApiProperty({ example: '2026-12-31' })
  endDate!: string;

  @ApiProperty()
  reason!: string;

  @ApiProperty({ enum: TRAINER_LEAVE_TYPE_VALUES })
  leaveType!: TrainerLeaveTypeValue;

  @ApiProperty({ enum: TRAINER_LEAVE_WIRE_STATUS_VALUES })
  status!: TrainerLeaveWireStatus;

  @ApiProperty()
  totalDays!: number;

  @ApiPropertyOptional()
  attachmentUrl?: string;

  @ApiProperty()
  createdAt!: string;
}
