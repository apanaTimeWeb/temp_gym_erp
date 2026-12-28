// RESPONSIBILITY: Validated write DTO for POST /api/v1/trainer/trainer_schedule/leaves (Rules 10, 46, 95).
// FLOW: HTTP Body -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> CommandController.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength, MinLength, ValidateIf } from 'class-validator';

import {
  TRAINER_LEAVE_MAX_REASON_LEN,
  TRAINER_LEAVE_MAX_URL_LEN,
  TRAINER_LEAVE_MIN_REASON_LEN,
  TRAINER_LEAVE_TYPE_VALUES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

import type { TrainerLeaveTypeValue } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

/** Request payload DTO (reason capped at DB varchar(300); FE Zod 500 CONFIG_DRIFT logged). */
export class CreateTrainerLeaveRequestDto {
  @ApiProperty({ example: '2026-12-30' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  startDate!: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  endDate!: string;

  @ApiProperty({ minLength: TRAINER_LEAVE_MIN_REASON_LEN, maxLength: TRAINER_LEAVE_MAX_REASON_LEN })
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(TRAINER_LEAVE_MIN_REASON_LEN)
  @MaxLength(TRAINER_LEAVE_MAX_REASON_LEN)
  reason!: string;

  @ApiProperty({ enum: TRAINER_LEAVE_TYPE_VALUES })
  @IsIn(TRAINER_LEAVE_TYPE_VALUES)
  leaveType!: TrainerLeaveTypeValue;

  @ApiPropertyOptional({ maxLength: TRAINER_LEAVE_MAX_URL_LEN })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((obj: { attachmentUrl?: string }) => typeof obj.attachmentUrl === 'string' && obj.attachmentUrl.length > 0)
  @IsString()
  @MaxLength(TRAINER_LEAVE_MAX_URL_LEN)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  attachmentUrl?: string;
}
