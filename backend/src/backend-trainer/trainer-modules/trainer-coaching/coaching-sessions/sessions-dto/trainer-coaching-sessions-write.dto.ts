// RESPONSIBILITY: Validates write payloads for session scheduling, editing, and attendance/no-show marking (Rules 10, 46, 59, 82A).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> DTO -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  TRAINER_SESSION_BOUNDS,
  TRAINER_SESSION_DURATIONS,
  TRAINER_SESSION_RECURRENCE_TYPES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Create session payload matching FE TrainerSessionsCreateSessionDtoSchema. */
export class CreateTrainerSessionDto {
  @ApiPropertyOptional({ description: 'Assigned member UUID (required for PT sessions stored in coaching_sessions).' })
  @IsOptional() @IsUUID('all')
  memberId?: string;

  @ApiProperty({ example: '2026-12-28' }) @Transform(trimPlain) @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @ApiProperty({ example: '09:00' }) @Transform(trimPlain) @IsString() @MaxLength(20)
  time!: string;

  @ApiProperty({ enum: TRAINER_SESSION_DURATIONS }) @IsIn(TRAINER_SESSION_DURATIONS)
  duration!: string;

  @ApiProperty({ enum: ['PT', 'Group'] }) @IsIn(['PT', 'Group'])
  type!: 'PT' | 'Group';

  @ApiPropertyOptional({ enum: TRAINER_SESSION_RECURRENCE_TYPES })
  @IsOptional() @IsIn(TRAINER_SESSION_RECURRENCE_TYPES)
  recurrenceType?: 'none' | 'weekly' | 'biweekly';

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(10)
  recurrenceEndDate?: string;

  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_SESSION_BOUNDS.LOCATION_MAX)
  location?: string;

  @ApiPropertyOptional({ maxLength: 80 }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_SESSION_BOUNDS.ROOM_MAX)
  room?: string;
}

/** Update session payload matching FE TrainerSessionsEditFormSchema. */
export class UpdateTrainerSessionDto {
  @ApiPropertyOptional({ example: '10:30' }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(20)
  time?: string;

  @ApiPropertyOptional({ enum: TRAINER_SESSION_DURATIONS }) @IsOptional() @IsIn(TRAINER_SESSION_DURATIONS)
  duration?: string;

  @ApiPropertyOptional({ maxLength: 120 }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_SESSION_BOUNDS.LOCATION_MAX)
  location?: string;

  @ApiPropertyOptional({ maxLength: 80 }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_SESSION_BOUNDS.ROOM_MAX)
  room?: string;
}

/** Attendance / No-Show payload (empty/omitted memberIds marks No Show per FE contract). */
export class MarkTrainerSessionAttendanceDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @ArrayMaxSize(50) @IsUUID('all', { each: true })
  memberIds?: string[];
}
