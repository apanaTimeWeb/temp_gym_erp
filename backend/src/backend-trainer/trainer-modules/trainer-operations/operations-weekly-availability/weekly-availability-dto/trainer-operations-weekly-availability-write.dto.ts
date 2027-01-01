// RESPONSIBILITY: Validates weekly availability slot DTO items for PATCH /api/v1/trainer/trainer_schedule/availability (Rules 10, 59, 82A).
// FLOW: CommandController (@Body ParseArrayPipe) -> WeeklyAvailabilitySlotDto -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { IsBoolean, IsIn, IsString, Matches } from 'class-validator';

import { TRAINER_AVAILABILITY_DAYS } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';

import type { TrainerDayOfWeek } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

/** Single weekday availability item matching FE TrainerScheduleWeeklyAvailabilitySchema 1:1. */
export class WeeklyAvailabilitySlotDto {
  @ApiProperty({ enum: TRAINER_AVAILABILITY_DAYS })
  @IsIn(TRAINER_AVAILABILITY_DAYS)
  day!: TrainerDayOfWeek;

  @ApiProperty()
  @IsBoolean()
  isAvailable!: boolean;

  @ApiProperty({ example: '06:00' })
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/, { message: 'startTime must be HH:mm (24h)' })
  startTime!: string;

  @ApiProperty({ example: '18:00' })
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/, { message: 'endTime must be HH:mm (24h)' })
  endTime!: string;
}
