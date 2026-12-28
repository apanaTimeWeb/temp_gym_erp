// RESPONSIBILITY: Validated query DTO for GET /api/v1/trainer/trainer_schedule/leaves (Rules 10, 94, 117).
// FLOW: HTTP Query Params -> GlobalValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { TRAINER_LEAVE_WIRE_STATUS_VALUES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

import type { TrainerLeaveWireStatus } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

/** Paginated leave requests filter DTO extending central PaginationQueryDto (Rule 94). */
export class TrainerLeavesListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TRAINER_LEAVE_WIRE_STATUS_VALUES })
  @IsOptional()
  @IsIn(TRAINER_LEAVE_WIRE_STATUS_VALUES)
  status?: TrainerLeaveWireStatus;
}
