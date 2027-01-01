// RESPONSIBILITY: Query & command DTOs for trainer-schedule endpoints (Rules 10, 12, 67, 117).
// FLOW: Global ValidationPipe -> Controllers -> Services.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  SHIFT_DAYS,
  SHIFT_LIMITS,
  SHIFT_PATTERNS,
  SHIFT_STATUS_WIRE_VALUES,
  type ShiftDayWire,
  type ShiftStatusWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

export class ManagerTrainerScheduleQueryDto {
  @ApiPropertyOptional({ description: 'Search by trainer name or role.' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(SHIFT_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: SHIFT_DAYS, description: 'Optional weekday filter.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim().toLowerCase() === 'all' ? undefined : trimStr({ value }),
  )
  @IsIn([...SHIFT_DAYS])
  day?: ShiftDayWire;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class ManagerShiftFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateTrainerShiftDto {
  @ApiProperty({ format: 'uuid' })
  @Transform(trimStr)
  @IsUUID()
  trainerId!: string;

  @ApiProperty({ enum: SHIFT_DAYS })
  @IsIn([...SHIFT_DAYS])
  day!: ShiftDayWire;

  @ApiProperty({ example: '06:00' })
  @Transform(trimStr)
  @IsString()
  @Matches(SHIFT_PATTERNS.TIME_HHMM)
  startTime!: string;

  @ApiProperty({ example: '14:00' })
  @Transform(trimStr)
  @IsString()
  @Matches(SHIFT_PATTERNS.TIME_HHMM)
  endTime!: string;

  @ApiProperty({ enum: SHIFT_STATUS_WIRE_VALUES, default: 'Active' })
  @IsIn([...SHIFT_STATUS_WIRE_VALUES])
  status!: ShiftStatusWire;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(SHIFT_LIMITS.MAX_NOTES_LEN)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(SHIFT_LIMITS.MAX_LOCATION_LEN)
  location?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  })
  @IsUUID()
  substituteTrainerId?: string;
}

export class UpdateTrainerShiftDto extends PartialType(CreateTrainerShiftDto) {}
