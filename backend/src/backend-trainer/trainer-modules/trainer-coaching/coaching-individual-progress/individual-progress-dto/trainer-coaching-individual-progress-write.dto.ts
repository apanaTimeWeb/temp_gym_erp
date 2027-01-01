// RESPONSIBILITY: Validates create and update payloads for member progress entries (Rules 10, 46, 59, 82A).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> DTO -> Orchestrator.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TRAINER_PROGRESS_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';

const optionalNumber = ({ value }: { value: unknown }): unknown =>
  value === '' || value === null ? undefined : value;

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Create progress entry payload matching FE TrainerProgressTrackingCreateProgressEntrySchema. */
export class CreateProgressEntryDto {
  @ApiProperty({ example: '2026-12-28' })
  @Transform(trimPlain) @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @ApiProperty({ minimum: 30, maximum: 300 })
  @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.WEIGHT_KG_MIN) @Max(TRAINER_PROGRESS_BOUNDS.WEIGHT_KG_MAX)
  weightKg!: number;

  @ApiProperty({ minimum: 100, maximum: 300 })
  @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.HEIGHT_CM_MIN) @Max(TRAINER_PROGRESS_BOUNDS.HEIGHT_CM_MAX)
  heightCm!: number;

  @ApiPropertyOptional({ minimum: 3, maximum: 60 })
  @IsOptional() @Transform(optionalNumber) @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.BODY_FAT_MIN) @Max(TRAINER_PROGRESS_BOUNDS.BODY_FAT_MAX)
  bodyFatPercent?: number;

  @ApiPropertyOptional({ minimum: 10, maximum: 150 })
  @IsOptional() @Transform(optionalNumber) @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.MUSCLE_MASS_MIN) @Max(TRAINER_PROGRESS_BOUNDS.MUSCLE_MASS_MAX)
  muscleMassKg?: number;

  @ApiPropertyOptional({ minimum: 10, maximum: 300 })
  @IsOptional() @Transform(optionalNumber) @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.CIRCUMFERENCE_MIN) @Max(TRAINER_PROGRESS_BOUNDS.CIRCUMFERENCE_MAX)
  chestCm?: number;

  @ApiPropertyOptional({ minimum: 10, maximum: 300 })
  @IsOptional() @Transform(optionalNumber) @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.CIRCUMFERENCE_MIN) @Max(TRAINER_PROGRESS_BOUNDS.CIRCUMFERENCE_MAX)
  waistCm?: number;

  @ApiPropertyOptional({ minimum: 10, maximum: 300 })
  @IsOptional() @Transform(optionalNumber) @Type(() => Number) @IsNumber()
  @Min(TRAINER_PROGRESS_BOUNDS.CIRCUMFERENCE_MIN) @Max(TRAINER_PROGRESS_BOUNDS.CIRCUMFERENCE_MAX)
  hipCm?: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_PROGRESS_BOUNDS.NOTES_MAX)
  notes?: string;
}

/** Partial progress entry update DTO. */
export class UpdateProgressEntryDto extends PartialType(CreateProgressEntryDto) {}
